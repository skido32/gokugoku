require "test_helper"
require "middleware/fly_forwarded_for"

class FlyForwardedForTest < ActiveSupport::TestCase
  # Fly のプロキシからの接続元(プライベートアドレス。Rails が既定で信頼する)
  PROXY = "fdaa:0:1::2".freeze
  # アプリの入口のアドレス(X-Forwarded-For の一番右に付く)
  INGRESS = "66.241.125.145".freeze

  test "picks the client IP that Fly added, not the app's ingress address" do
    assert_equal "203.0.113.9", remote_ip("203.0.113.9, #{INGRESS}")
  end

  test "ignores an IP the client put in X-Forwarded-For" do
    assert_equal "203.0.113.9", remote_ip("198.51.100.1, 203.0.113.9, #{INGRESS}")
  end

  test "works for IPv6 clients" do
    assert_equal "2001:db8::1", remote_ip("2001:db8::1, 2a09:8280:1::249:fe23:0")
  end

  test "falls back to the connection address without X-Forwarded-For" do
    assert_equal PROXY, remote_ip(nil)
    assert_equal PROXY, remote_ip(INGRESS)
  end

  private
    def remote_ip(forwarded_for)
      env = Rack::MockRequest.env_for("/", "REMOTE_ADDR" => PROXY)
      env["HTTP_X_FORWARDED_FOR"] = forwarded_for if forwarded_for
      app = ->(e) { [ 200, {}, [ ActionDispatch::Request.new(e).remote_ip ] ] }
      stack = FlyForwardedFor.new(ActionDispatch::RemoteIp.new(app))
      stack.call(env).last.first
    end
end
