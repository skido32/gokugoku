require "test_helper"

class InvitationsTest < ActionDispatch::IntegrationTest
  setup do
    users(:newcomer).update!(name: "おばあちゃん")
  end

  def issue_code(user = users(:mama))
    post "/v1/family/invitations", headers: auth_headers(user)
    assert_response :created
    response.parsed_body["code"]
  end

  test "メンバーが招待コードを発行し、参加した人はメンバーになる" do
    code = issue_code
    joiner = auth_headers(users(:newcomer))

    post "/v1/invitations/preview", params: { code: }, headers: joiner, as: :json
    assert_response :ok
    assert_equal "うちの家族", response.parsed_body.dig("family", "name")
    assert_equal "ママ", response.parsed_body.dig("invited_by", "name")

    post "/v1/invitations/accept", params: { code: }, headers: joiner, as: :json
    assert_response :created
    assert_equal families(:ours).id, response.parsed_body["id"]
    assert users(:newcomer).reload.membership.member?
  end

  test "家族に入っていなければ、招待コードを発行できない" do
    post "/v1/family/invitations", headers: auth_headers(users(:newcomer))

    assert_response :not_found
  end

  test "満員の家族は、招待コードを発行できない" do
    family = families(:ours)
    (Family::MAX_MEMBERS - family.memberships.count).times { |i| family.memberships.create!(user: User.create!(name: "人#{i}"), role: :member) }

    post "/v1/family/invitations", headers: auth_headers(users(:papa))

    assert_response :unprocessable_content
    assert_equal "family_full", response.parsed_body.dig("error", "code")
  end

  test "発行した後に満員になったら、参加できない" do
    code = issue_code
    family = families(:ours)
    (Family::MAX_MEMBERS - family.memberships.count).times { |i| family.memberships.create!(user: User.create!(name: "人#{i}"), role: :member) }

    post "/v1/invitations/accept", params: { code: }, headers: auth_headers(users(:newcomer)), as: :json

    assert_response :unprocessable_content
    assert_equal "family_full", response.parsed_body.dig("error", "code")
  end

  test "使用済み・期限切れ・誤りのコードは、同じ 422 で拒否する" do
    used = issue_code
    post "/v1/invitations/accept", params: { code: used }, headers: auth_headers(users(:newcomer)), as: :json
    expired = Invitation.issue!(families(:others), invited_by: users(:other_parent)).code
    stranger = auth_headers(User.create!(name: "知らない人"))

    travel 8.days do
      [ used, expired, "ABCDEFGH" ].each do |code|
        post "/v1/invitations/accept", params: { code: }, headers: stranger, as: :json
        assert_response :unprocessable_content
        assert_equal "invalid_code", response.parsed_body.dig("error", "code")
      end
    end
  end

  test "すでに家族に入っていると、参加できない(コードも使われない)" do
    code = Invitation.issue!(families(:others), invited_by: users(:other_parent)).code

    post "/v1/invitations/accept", params: { code: }, headers: auth_headers(users(:papa)), as: :json

    assert_response :conflict
    assert Invitation.find_usable(code)
    assert_equal families(:ours), users(:papa).reload.family
  end

  test "呼び名がないと、参加できない" do
    users(:newcomer).update!(name: nil)

    post "/v1/invitations/accept", params: { code: issue_code }, headers: auth_headers(users(:newcomer)), as: :json

    assert_response :unprocessable_content
    assert_equal "name_required", response.parsed_body.dig("error", "code")
  end

  test "確認と参加は、合わせて利用者ごとに10分5回まで" do
    joiner = auth_headers(users(:newcomer))
    3.times { post "/v1/invitations/preview", params: { code: "ABCDEFGH" }, headers: joiner, as: :json }
    2.times { post "/v1/invitations/accept", params: { code: "ABCDEFGH" }, headers: joiner, as: :json }

    post "/v1/invitations/accept", params: { code: "ABCDEFGH" }, headers: joiner, as: :json

    assert_response :too_many_requests
  end

  test "同じ IP からは、利用者を変えても10分5回まで" do
    5.times do
      post "/v1/invitations/preview", params: { code: "ABCDEFGH" }, headers: auth_headers(User.create!), as: :json
    end

    post "/v1/invitations/preview", params: { code: "ABCDEFGH" }, headers: auth_headers(User.create!), as: :json

    assert_response :too_many_requests
  end
end
