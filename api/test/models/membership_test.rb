require "test_helper"

class MembershipTest < ActiveSupport::TestCase
  test "利用者は1つの家族にだけ所属できる(DB の一意制約)" do
    membership = Membership.new(user: users(:papa), family: families(:others), role: :member)

    assert_raises(ActiveRecord::RecordNotUnique) do
      membership.save!(validate: false)
    end
  end

  test "家族の利用者は6人まで" do
    family = families(:ours)
    4.times { |i| Membership.create!(user: User.create!(name: "親#{i}"), family:, role: :member) }
    assert_equal Family::MAX_MEMBERS, family.memberships.count

    seventh = Membership.new(user: users(:newcomer), family:, role: :member)

    assert_not seventh.valid?
    assert seventh.errors.added?(:family, :full, count: Family::MAX_MEMBERS)
  end

  test "役割は owner か member だけ" do
    membership = Membership.new(user: users(:newcomer), family: families(:others), role: "admin")

    assert_not membership.valid?
  end

  test "メンバーが抜けても、オーナーはそのまま" do
    memberships(:mama).withdraw!

    assert memberships(:papa).reload.owner?
    assert Family.exists?(families(:ours).id)
  end

  test "オーナーが抜けたら、最も早く参加した人がオーナーを引き継ぐ" do
    later = travel(1.minute) { families(:ours).memberships.create!(user: users(:newcomer), role: :member) }

    memberships(:papa).withdraw!

    assert memberships(:mama).reload.owner?
    assert later.reload.member?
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
