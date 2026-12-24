require "test_helper"

class FeedingHistoryTest < ActiveSupport::TestCase
  setup do
    freeze_time
    FeedingEvent.delete_all
    @events = Array.new(5) do |i|
      FeedingEvent.create!(
        family: families(:ours), child: i.even? ? children(:elder) : children(:younger), recorded_by: users(:papa),
        fed_at: (i < 2 ? 1.hour.ago : (i + 1).hours.ago), # 最初の2件は同じ時刻
        kind: :formula, operation_id: SecureRandom.uuid, client_request_id: "h#{i}"
      )
    end
  end

  def history = FeedingHistory.new(families(:ours))

  test "カーソルで、漏れも重複もなく続きを読める(同じ時刻の記録があっても)" do
    seen = []
    cursor = nil
    loop do
      page = history.page(cursor:, limit: 2)
      seen.concat(page.events)
      cursor = page.cursor
      break if cursor.nil?
    end

    assert_equal @events.sort_by { [ -it.fed_at.to_f, it.id ] }.map(&:id).sort, seen.map(&:id).sort
    assert_equal seen.size, seen.uniq.size
    assert(seen.each_cons(2).all? { |a, b| a.fed_at >= b.fed_at })
  end

  test "続きがなければ、カーソルは nil" do
    assert_nil history.page(limit: 5).cursor
    assert history.page(limit: 4).cursor
  end

  test "取り消した記録は返さず、古い記録は返す" do
    @events.first.update!(deleted_at: Time.current)
    old = FeedingEvent.new(
      family: families(:ours), child: children(:elder), recorded_by: users(:papa), fed_at: 2.years.ago,
      kind: :formula, operation_id: SecureRandom.uuid, client_request_id: "old"
    ).tap { it.save!(validate: false) }

    events = history.page(limit: 100).events
    assert_equal 5, events.size
    assert_equal old.id, events.last.id
  end

  test "不正なカーソルは、InvalidCursor" do
    [ "!!", Base64.urlsafe_encode64("x|y"), Base64.urlsafe_encode64("#{Time.current.iso8601}|not-uuid") ].each do |cursor|
      assert_raises(FeedingHistory::InvalidCursor) { history.page(cursor:) }
    end
  end
end
