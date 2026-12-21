require "test_helper"

class Maintenance::CleanupTest < ActiveSupport::TestCase
  def create_event(**attrs)
    # 1年より前の時刻は検証で受け付けないため、検証を飛ばして作る
    FeedingEvent.new(
      family: families(:ours), child: children(:elder), recorded_by: users(:papa),
      fed_at: Time.current, kind: :formula, operation_id: SecureRandom.uuid,
      client_request_id: SecureRandom.uuid, **attrs
    ).tap { it.save!(validate: false) }
  end

  test "家族の誰も1年使っていなければ、家族ごと(子ども・記録)消す" do
    freeze_time
    families(:ours).update_columns(created_at: 2.years.ago)
    families(:others).update_columns(created_at: 2.years.ago)
    travel_to(1.year.ago - 1.minute) { Session.start!(users(:papa)) }
    old_event = create_event(fed_at: 2.years.ago)
    travel_to(1.year.ago) { Session.start!(users(:other_parent)) } # ちょうど1年前は、まだ使っているとみなす

    Maintenance::Cleanup.call

    assert_not Family.exists?(families(:ours).id)
    assert_not Child.exists?(children(:elder).id)
    assert_not FeedingEvent.exists?(old_event.id)
    assert Family.exists?(families(:others).id)
  end

  test "誰か1人でも1年以内に使っていれば、古い記録も残す" do
    freeze_time
    families(:ours).update_columns(created_at: 2.years.ago)
    travel_to(2.years.ago) { Session.start!(users(:papa)) }
    Session.start!(users(:mama))
    old_event = create_event(fed_at: 2.years.ago)

    Maintenance::Cleanup.call

    assert FeedingEvent.exists?(old_event.id)
  end

  test "作ってから1年たたない家族は、使っていなくても消さない" do
    Maintenance::Cleanup.call

    assert Family.exists?(families(:ours).id)
  end

  test "論理削除から24時間を過ぎた記録を消す" do
    freeze_time
    old_deleted = create_event(deleted_at: 24.hours.ago - 1.second)
    recent_deleted = create_event(deleted_at: 24.hours.ago)

    Maintenance::Cleanup.call

    assert_not FeedingEvent.exists?(old_deleted.id)
    assert FeedingEvent.exists?(recent_deleted.id)
  end

  test "失効したセッションを消し、使えるセッションは残す" do
    revoked = Session.start!(users(:papa)).tap(&:revoke!)
    active = Session.start!(users(:papa))

    Maintenance::Cleanup.call

    assert_not Session.exists?(revoked.id)
    assert Session.exists?(active.id)
  end

  test "使用済み・期限切れの引き継ぎコードを消し、使えるコードは残す" do
    used = TransferCode.issue!(users(:papa)).tap { |code| TransferCode.redeem!(code.code) }
    expired = travel_to(25.hours.ago) { TransferCode.issue!(users(:mama)) }
    usable = TransferCode.issue!(users(:other_parent))

    Maintenance::Cleanup.call

    assert_not TransferCode.exists?(used.id)
    assert_not TransferCode.exists?(expired.id)
    assert TransferCode.exists?(usable.id)
  end

  test "使用済み・期限切れの招待コードを消し、使えるコードは残す" do
    accepted = Invitation.issue!(families(:ours), invited_by: users(:papa)).tap { |i| Invitation.accept!(i.code, user: users(:newcomer)) }
    expired = travel_to(8.days.ago) { Invitation.issue!(families(:others), invited_by: users(:other_parent)) }
    usable = Invitation.issue!(families(:ours), invited_by: users(:papa))

    Maintenance::Cleanup.call

    assert_not Invitation.exists?(accepted.id)
    assert_not Invitation.exists?(expired.id)
    assert Invitation.exists?(usable.id)
  end

  test "放置された利用者を消す" do
    abandoned = travel_to(31.days.ago) { User.create! }

    Maintenance::Cleanup.call

    assert_not User.exists?(abandoned.id)
    assert User.exists?(users(:papa).id)
  end

  test "消した件数を返し、2回目は何も消さない" do
    create_event(deleted_at: 2.days.ago)

    assert_equal 1, Maintenance::Cleanup.call[:feeding_events]
    assert_equal({ families: 0, feeding_events: 0, sessions: 0, transfer_codes: 0, invitations: 0, users: 0 }, Maintenance::Cleanup.call)
  end

  test "件数が多くても、分けて消す" do
    5.times { create_event(deleted_at: 2.days.ago) }

    assert_equal 5, Maintenance::Cleanup.call(batch_size: 2)[:feeding_events]
  end
end
