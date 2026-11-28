require "test_helper"

class InvitationTest < ActiveSupport::TestCase
  def issue(family = families(:ours), by: users(:papa))
    Invitation.issue!(family, invited_by: by)
  end

  test "8文字のコードを発行し、平文ではなく HMAC を保存する" do
    invitation = issue

    assert_match(/\A[2-9A-HJ-NP-Z]{8}\z/, invitation.code)
    assert_equal Invitation.digest(invitation.code), invitation.reload.code_digest
  end

  test "招待コードと引き継ぎコードは、別の鍵で HMAC を取る" do
    assert_not_equal Invitation.digest("ABCDEFGH"), TransferCode.digest("ABCDEFGH")
  end

  test "コードで、メンバーとして家族に参加する" do
    code = issue.code

    membership = Invitation.accept!(code, user: users(:newcomer))

    assert_equal families(:ours), membership.family
    assert membership.member?
  end

  test "1回しか使えない" do
    code = issue.code
    Invitation.accept!(code, user: users(:newcomer))

    assert_nil Invitation.accept!(code, user: User.create!(name: "3人目"))
  end

  test "7日を過ぎると使えない" do
    freeze_time
    code = issue.code

    travel 7.days - 1.second do
      assert Invitation.find_usable(code)
    end
    travel 7.days do
      assert_nil Invitation.accept!(code, user: users(:newcomer))
    end
  end

  test "発行し直すと、古い未使用のコードは使えなくなる" do
    old_code = issue.code
    new_code = issue(by: users(:mama)).code

    assert_nil Invitation.find_usable(old_code)
    assert Invitation.find_usable(new_code)
  end

  test "発行し直しても、他の家族のコードは残る" do
    others_code = issue(families(:others), by: users(:other_parent)).code

    issue

    assert Invitation.find_usable(others_code)
  end

  test "家族が満員なら参加できず、コードは使われないまま残る" do
    family = families(:ours)
    (Family::MAX_MEMBERS - family.memberships.count).times { |i| family.memberships.create!(user: User.create!(name: "人#{i}"), role: :member) }
    code = issue.code

    assert_raises(ActiveRecord::RecordInvalid) { Invitation.accept!(code, user: users(:newcomer)) }
    assert Invitation.find_usable(code)
  end
end
