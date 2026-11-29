require "test_helper"

class MeTest < ActionDispatch::IntegrationTest
  test "自分の情報と、所属する家族を返す" do
    get "/v1/me", headers: auth_headers(users(:papa))

    assert_response :ok
    assert_equal users(:papa).id, response.parsed_body.dig("user", "id")
    assert_equal families(:ours).id, response.parsed_body.dig("family", "id")
    assert_equal memberships(:papa).role, response.parsed_body.dig("family", "role")
  end

  test "呼び名を設定する" do
    patch "/v1/me", params: { user: { name: " パパ " } }, headers: auth_headers(users(:newcomer)), as: :json

    assert_response :ok
    assert_equal "パパ", users(:newcomer).reload.name
  end

  test "呼び名が長すぎると 422" do
    patch "/v1/me", params: { user: { name: "あ" * 21 } }, headers: auth_headers(users(:newcomer)), as: :json

    assert_response :unprocessable_content
    assert_equal "validation_failed", response.parsed_body.dig("error", "code")
    assert response.parsed_body.dig("error", "details", "name")
  end

  test "パラメーターがなければ 422" do
    patch "/v1/me", params: {}, headers: auth_headers, as: :json

    assert_response :unprocessable_content
  end

  test "アカウントを削除すると、トークンは使えなくなり、家族の記録は記録者なしで残る" do
    headers = auth_headers(users(:mama))
    TransferCode.issue!(users(:mama))
    event = feeding_events(:elder_morning)
    event.update!(recorded_by: users(:mama))

    assert_difference -> { User.count } => -1, -> { Session.count } => -1, -> { TransferCode.count } => -1 do
      delete("/v1/me", headers:)
    end

    assert_response :no_content
    assert_nil event.reload.recorded_by_id
    assert Family.exists?(families(:ours).id)
    get("/v1/me", headers:)
    assert_response :unauthorized
  end

  test "オーナーが削除すると、残ったメンバーがオーナーを引き継ぐ" do
    delete "/v1/me", headers: auth_headers(users(:papa))

    assert_response :no_content
    assert memberships(:mama).reload.owner?
  end

  test "家族の最後の1人が削除すると、家族と子ども・記録・招待をすべて消す" do
    family = families(:ours)
    Invitation.issue!(family, invited_by: users(:papa))
    memberships(:mama).withdraw!

    delete "/v1/me", headers: auth_headers(users(:papa))

    assert_response :no_content
    assert_not Family.exists?(family.id)
    assert_equal 0, Child.where(family_id: family.id).count
    assert_equal 0, FeedingEvent.where(family_id: family.id).count
    assert_equal 0, Invitation.where(family_id: family.id).count
    assert Family.exists?(families(:others).id) # 他の家族には影響しない
  end

  test "家族に入る前でも削除できる" do
    assert_difference -> { User.count }, -1 do
      delete "/v1/me", headers: auth_headers(users(:newcomer))
    end
    assert_response :no_content
  end

  test "ログインしていなければ 401" do
    delete "/v1/me"

    assert_response :unauthorized
  end
end
