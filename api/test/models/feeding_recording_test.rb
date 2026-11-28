require "test_helper"

class FeedingRecordingTest < ActiveSupport::TestCase
  def record(user: users(:papa), **attrs)
    FeedingRecording.new(
      family: families(:ours), user:, client_request_id: SecureRandom.uuid,
      child_ids: [ children(:elder).id ], **attrs
    ).call
  end

  test "「全員」は子どもの数だけ記録を作り、同じ操作として束ねる" do
    result = record(child_ids: [ children(:younger).id, children(:elder).id ])

    assert result.created
    assert_equal [ children(:elder), children(:younger) ], result.events.map(&:child) # 並び順
    assert_equal [ result.operation_id ], result.events.map(&:operation_id).uniq
  end

  test "種類を省略すると、子どもごとのいつもの種類で記録する" do
    children(:younger).update!(default_feeding_kind: :mixed)

    result = record(child_ids: [ children(:elder).id, children(:younger).id ])

    assert_equal %w[formula mixed], result.events.map(&:kind)
  end

  test "種類を指定すると、全員に同じ種類を使う" do
    result = record(child_ids: [ children(:elder).id, children(:younger).id ], kind: "breast", amount_ml: 100)

    assert_equal %w[breast breast], result.events.map(&:kind)
    assert_equal [ nil, nil ], result.events.map(&:amount_ml)
  end

  test "同じ client_request_id の再送は、記録を増やさず、同じ記録を返す" do
    first = record(client_request_id: "same")

    second = nil
    assert_no_difference -> { FeedingEvent.count } do
      second = record(client_request_id: "same")
    end

    assert_not second.created
    assert_equal first.events.map(&:id), second.events.map(&:id)
  end

  test "取り消した操作を再送しても、記録は復活しない" do
    first = record(client_request_id: "undone")
    FeedingEvent.where(operation_id: first.operation_id).update_all(deleted_at: Time.current)

    second = record(client_request_id: "undone")

    assert_not second.created
    assert second.events.all?(&:deleted?)
  end

  test "検索と登録の間に同じリクエストが割り込んでも、DB の制約で1件にし、既存の記録を返す" do
    first = record(client_request_id: "race")
    # 検索をすり抜けた2つ目のリクエストを再現する(1回目の検索だけ、空を返す)
    racing = Class.new(FeedingRecording) do
      private
        def existing_events
          @lookups = (@lookups || 0) + 1
          @lookups == 1 ? [] : super
        end
    end

    result = nil
    assert_no_difference -> { FeedingEvent.count } do
      result = racing.new(family: families(:ours), user: users(:mama), client_request_id: "race", child_ids: [ children(:elder).id ]).call
    end
    assert_not result.created
    assert_equal first.events.map(&:id), result.events.map(&:id)
  end

  test "別のタップ(別の client_request_id)は、別の記録になる" do
    assert_difference -> { FeedingEvent.count }, 2 do
      record
      record
    end
  end

  test "他の家族の子どもが混ざっていたら、1件も記録しない" do
    assert_no_difference -> { FeedingEvent.count } do
      assert_raises(ActiveRecord::RecordNotFound) do
        record(child_ids: [ children(:elder).id, children(:others_child).id ])
      end
    end
  end

  test "子どもは1〜4人で、重複できない" do
    [ [], [ children(:elder).id ] * 2 ].each do |child_ids|
      assert_raises(ActiveModel::ValidationError) { record(child_ids:) }
    end
  end

  test "一部の子が不正なら、1件も記録しない" do
    assert_no_difference -> { FeedingEvent.count } do
      assert_raises(ActiveRecord::RecordInvalid) do
        record(child_ids: [ children(:elder).id, children(:younger).id ], amount_ml: 501)
      end
    end
  end

  test "時刻を省略するとサーバー時刻、2分以内の未来はサーバー時刻に丸め、それより先は不可" do
    freeze_time

    assert_equal Time.current, record.events.first.fed_at
    assert_equal Time.current, record(fed_at: 2.minutes.from_now).events.first.fed_at
    assert_raises(ActiveRecord::RecordInvalid) { record(fed_at: 2.minutes.from_now + 1.second) }
  end

  test "端末の時刻(過去)をそのまま記録する" do
    tapped_at = 30.seconds.ago.change(usec: 0)

    assert_equal tapped_at, record(fed_at: tapped_at).events.first.fed_at
  end

  test "保持期間(90日)より前の時刻は受け付けない" do
    freeze_time

    assert record(fed_at: 90.days.ago).created
    error = assert_raises(ActiveRecord::RecordInvalid) { record(fed_at: 90.days.ago - 1.second) }
    assert error.record.errors.added?(:fed_at, :too_old)
  end

  test "記録するときに、その家族の保持期間を過ぎた記録を消す" do
    old = FeedingEvent.new(
      family: families(:ours), child: children(:elder), recorded_by: users(:papa), fed_at: 91.days.ago,
      kind: :formula, operation_id: SecureRandom.uuid, client_request_id: "old"
    ).tap { it.save!(validate: false) }

    record

    assert_not FeedingEvent.exists?(old.id)
  end

  test "同じ子に、他の人が5分以内に記録していたら、記録した上で知らせる" do
    freeze_time
    record(user: users(:mama), fed_at: 2.minutes.ago)

    result = record(user: users(:papa))

    assert result.created
    assert_equal [ { code: "possibly_duplicate", child_id: children(:elder).id, by: { name: "ママ" }, seconds_ago: 120 } ],
                 result.warnings
  end

  test "自分の記録、5分より前の記録、取り消した記録、他の子の記録では知らせない" do
    freeze_time
    record(user: users(:papa), fed_at: 1.minute.ago)
    record(user: users(:mama), fed_at: 5.minutes.ago - 1.second)
    undone = record(user: users(:mama), fed_at: 1.minute.ago)
    FeedingEvent.where(operation_id: undone.operation_id).update_all(deleted_at: Time.current)
    record(user: users(:mama), child_ids: [ children(:younger).id ])

    assert_empty record(user: users(:papa)).warnings
  end
end
