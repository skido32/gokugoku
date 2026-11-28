require "test_helper"

class DashboardApiTest < ActionDispatch::IntegrationTest
  test "ホームの表示に必要な情報を返す" do
    get "/v1/dashboard", headers: auth_headers

    assert_response :ok
    body = response.parsed_body
    assert body["server_time"]
    elder, younger = body["children"]
    assert_equal [ "あお", "blue", "formula" ], elder.values_at("name", "color", "default_feeding_kind")
    assert_equal 120, elder.dig("last_feeding", "amount_ml")
    assert_equal({ "last_ml" => 120, "frequent_ml" => [ 120 ] }, elder.dig("amount_suggestions", "formula"))
    assert_nil younger["last_feeding"] # 記録なし
    assert_equal [ feeding_events(:elder_morning).id ], body["recent_feedings"].map { it["id"] }
  end

  test "変化がなければ 304、記録が増えたら 200" do
    headers = auth_headers
    get("/v1/dashboard", headers:)
    etag = response.headers["ETag"]
    assert etag

    get "/v1/dashboard", headers: headers.merge("If-None-Match" => etag)
    assert_response :not_modified

    post "/v1/feedings", params: { client_request_id: "new", child_ids: [ children(:younger).id ] }, headers:, as: :json
    get "/v1/dashboard", headers: headers.merge("If-None-Match" => etag)
    assert_response :ok
  end

  test "パートナーの記録が、次の取得で反映される" do
    papa = auth_headers(users(:papa))
    get "/v1/dashboard", headers: papa
    etag = response.headers["ETag"]

    post "/v1/feedings", params: { client_request_id: "mama-1", child_ids: [ children(:younger).id ] },
                         headers: auth_headers(users(:mama)), as: :json

    get "/v1/dashboard", headers: papa.merge("If-None-Match" => etag)
    assert_response :ok
    assert_equal "ママ", response.parsed_body["children"].second.dig("last_feeding", "recorded_by", "name")
  end

  test "家族の ETag は、他の家族の変化では変わらない" do
    headers = auth_headers
    get("/v1/dashboard", headers:)
    etag = response.headers["ETag"]

    post "/v1/feedings", params: { client_request_id: "o", child_ids: [ children(:others_child).id ] },
                         headers: auth_headers(users(:other_parent)), as: :json

    get "/v1/dashboard", headers: headers.merge("If-None-Match" => etag)
    assert_response :not_modified
  end

  test "履歴を、カーソルで続けて読む" do
    headers = auth_headers
    3.times { |i| post "/v1/feedings", params: { client_request_id: "h#{i}", child_ids: [ children(:elder).id ], fed_at: (i + 5).hours.ago.iso8601 }, headers:, as: :json }

    get("/v1/feedings", params: { limit: 2 }, headers:)
    assert_response :ok
    first = response.parsed_body
    assert_equal 2, first["feedings"].size

    get("/v1/feedings", params: { limit: 2, cursor: first["cursor"] }, headers:)
    second = response.parsed_body
    assert_equal 2, second["feedings"].size
    assert_nil second["cursor"]
    assert_empty first["feedings"].map { it["id"] } & second["feedings"].map { it["id"] }
  end

  test "不正なカーソルは 422" do
    get "/v1/feedings", params: { cursor: "broken" }, headers: auth_headers

    assert_response :unprocessable_content
  end

  test "家族に入っていなければ 404" do
    get "/v1/dashboard", headers: auth_headers(users(:newcomer))

    assert_response :not_found
  end
end
