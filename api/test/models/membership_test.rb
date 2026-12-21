require "test_helper"

class MembershipTest < ActiveSupport::TestCase
  test "利用者は1つの家族にだけ所属できる(DB の一意制約)" do
    membership = Membership.new(user: users(:papa), family: families(:others))

    assert_raises(ActiveRecord::RecordNotUnique) do
      membership.save!(validate: false)
    end
  end

  test "家族の利用者は6人まで" do
    family = families(:ours)
    4.times { |i| Membership.create!(user: User.create!(name: "親#{i}"), family:) }
    assert_equal Family::MAX_MEMBERS, family.memberships.count

    seventh = Membership.new(user: users(:newcomer), family:)

    assert_not seventh.valid?
    assert seventh.errors.added?(:family, :full, count: Family::MAX_MEMBERS)
  end

  test "1人が抜けても、残りの人がいれば家族は残る" do
    memberships(:papa).withdraw!

    assert Family.exists?(families(:ours).id)
    assert memberships(:mama).reload
  end

  test "最後の1人が抜けたら、家族と子ども・記録を消す" do
    family = families(:others)
    FeedingEvent.create!(
      family:, child: children(:others_child), recorded_by: users(:other_parent), fed_at: Time.current,
      kind: :formula, operation_id: SecureRandom.uuid, client_request_id: "last"
    )

    memberships(:other_parent).withdraw!

    assert_not Family.exists?(family.id)
    assert_not Child.exists?(children(:others_child).id)
    assert_equal 0, FeedingEvent.where(family_id: family.id).count
    assert User.exists?(users(:other_parent).id)
  end
end
