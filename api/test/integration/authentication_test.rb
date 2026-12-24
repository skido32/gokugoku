require "test_helper"

class AuthenticationTest < ActionDispatch::IntegrationTest
  test "トークンがなければ 401" do
    get "/v1/me"

    assert_response :unauthorized
    assert_equal "unauthenticated", response.parsed_body.dig("error", "code")
    assert_equal "Bearer", response.headers["WWW-Authenticate"]
  end

  test "誤ったトークン・Bearer 以外の形式では 401" do
    get "/v1/me", headers: { "Authorization" => "Bearer wrong" }
    assert_response :unauthorized

    token = Session.start!(users(:papa)).token
    get "/v1/me", headers: { "Authorization" => "Token #{token}" }
    assert_response :unauthorized
  end

  test "失効したセッションでは 401" do
    session = Session.start!(users(:papa))
    session.revoke!

    get "/v1/me", headers: { "Authorization" => "Bearer #{session.token}" }

    assert_response :unauthorized
  end
end
