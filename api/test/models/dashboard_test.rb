require "test_helper"

class DashboardTest < ActiveSupport::TestCase
  setup { freeze_time }

  def create_event(child: children(:elder), user: users(:papa), **attrs)
    FeedingEvent.create!(
      family: families(:ours), child:, recorded_by: user, fed_at: 1.hour.ago, kind: :formula,
      operation_id: SecureRandom.uuid, client_request_id: SecureRandom.uuid, **attrs
    )
  end

  def dashboard = Dashboard.new(families(:ours))

  test "子どもごとの前回の授乳。取り消した記録は数えず、記録がない子は含めない" do
    latest = create_event(fed_at: 10.minutes.ago)
    create_event(fed_at: 5.minutes.ago, deleted_at: Time.current)

    assert_equal latest, dashboard.last_feedings[children(:elder).id]
    assert_nil dashboard.last_feedings[children(:younger).id]
  end

  test "直近24時間の記録を、新しい順に返す" do
    old = create_event(fed_at: 24.hours.ago - 1.second)
    edge = create_event(fed_at: 24.hours.ago)

    recent = dashboard.recent_feedings

    assert_equal [ feeding_events(:elder_morning), edge ], recent
    assert_not_includes recent, old
    assert_equal FeedingHistory.encode_cursor(edge), dashboard.cursor
  end

  test "量の最初の値は、同じ種類で量のある直近の記録" do
    create_event(kind: :formula, amount_ml: 100, fed_at: 1.hour.ago) # 固定データ(3時間前の 120)より新しい
    create_event(kind: :formula, amount_ml: nil, fed_at: 50.minutes.ago) # 量のない記録は飛ばす
    create_event(kind: :mixed, amount_ml: 40, fed_at: 30.minutes.ago)

    suggestions = dashboard.amount_suggestions[children(:elder).id]

    assert_equal 100, suggestions["formula"][:last_ml]
    assert_equal 40, suggestions["mixed"][:last_ml]
    assert_nil dashboard.amount_suggestions[children(:younger).id]["formula"][:last_ml]
  end

  test "よく使う量: 7日間で回数の多い順に5つ選び、小さい順に並べる" do
    { 120 => 3, 140 => 2, 100 => 2, 80 => 1, 160 => 1, 60 => 1 }.each do |amount, times|
      times.times { create_event(amount_ml: amount, fed_at: 2.days.ago) }
    end
    create_event(amount_ml: 60, fed_at: 1.day.ago) # 60 は2回目なので、新しい 80 / 160 より回数で勝つ
    create_event(amount_ml: 200, fed_at: 7.days.ago - 1.second) # 7日より前は数えない

    frequent = dashboard.amount_suggestions[children(:elder).id]["formula"][:frequent_ml]

    # 回数: 120=4(固定データを含む), 140=2, 100=2, 60=2, 80/160=1 → 上位5つは 120,140,100,60 と、80/160 の新しい方
    assert_equal 5, frequent.size
    assert_equal frequent.sort, frequent
    assert_equal [ 60, 100, 120, 140 ], frequent - [ 80, 160 ]
    assert_not_includes frequent, 200
  end

  test "よく使う量には、前回の量を必ず含める(量を変えた直後でも選べる)" do
    [ 60, 80, 100, 140, 160 ].each { |amount| 2.times { create_event(amount_ml: amount, fed_at: 2.days.ago) } }
    create_event(amount_ml: 180, fed_at: 10.minutes.ago) # 増やした量。まだ1回だけ

    frequent = dashboard.amount_suggestions[children(:elder).id]["formula"][:frequent_ml]

    # 回数: 120=1(固定データ), 他は2。180 を必ず入れ、残り4つを回数の多い順に選ぶ
    assert_equal 5, frequent.size
    assert_includes frequent, 180
    assert_not_includes frequent, 120
  end

  test "前回の量が7日より前でも、よく使う量に含める" do
    create_event(child: children(:younger), amount_ml: 90, fed_at: 8.days.ago)

    assert_equal [ 90 ], dashboard.amount_suggestions[children(:younger).id]["formula"][:frequent_ml]
  end

  test "よく使う量は、種類ごと・子どもごとに分ける" do
    create_event(kind: :mixed, amount_ml: 40)
    create_event(child: children(:younger), amount_ml: 90)

    elder = dashboard.amount_suggestions[children(:elder).id]

    assert_equal [ 120 ], elder["formula"][:frequent_ml]
    assert_equal [ 40 ], elder["mixed"][:frequent_ml]
    assert_equal [ 90 ], dashboard.amount_suggestions[children(:younger).id]["formula"][:frequent_ml]
  end

  test "記録・子ども・呼び名が変わると、キャッシュのキーが変わる" do
    before = dashboard.cache_key
    assert_equal before, dashboard.cache_key

    [
      -> { create_event },
      -> { FeedingEvent.last.update!(deleted_at: Time.current) },
      -> { children(:elder).update!(name: "あおい") },
      -> { users(:mama).update!(name: "かあさん") }
    ].each do |change|
      travel 1.second
      key = dashboard.cache_key
      change.call
      assert_not_equal key, dashboard.cache_key
    end
  end

  test "他の家族の記録は含めない" do
    FeedingEvent.create!(
      family: families(:others), child: children(:others_child), recorded_by: users(:other_parent),
      fed_at: 1.minute.ago, kind: :formula, amount_ml: 77, operation_id: SecureRandom.uuid, client_request_id: "o"
    )

    assert_equal [ families(:ours).id ], dashboard.recent_feedings.map(&:family_id).uniq
    assert_not_includes dashboard.amount_suggestions.values.flat_map { it.values.flat_map { it[:frequent_ml] } }, 77
  end
end
