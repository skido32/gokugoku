require "test_helper"

class ChildrenTest < ActionDispatch::IntegrationTest
  test "家族の子どもを、並び順で返す" do
    get "/v1/children", headers: auth_headers(users(:mama))

    assert_response :ok
    assert_equal %w[あお もも], response.parsed_body["children"].map { it["name"] }
    assert_equal %w[id name birthday color position default_feeding_kind].sort, response.parsed_body["children"].first.keys.sort
  end

  test "子どもを登録すると、空いている色と位置が割り当てられ、いつもの種類はミルク" do
    post "/v1/children", params: { child: { name: "みどり", birthday: "2026-10-01" } }, headers: auth_headers, as: :json

    assert_response :created
    body = response.parsed_body
    assert_equal [ "green", 2, "formula", "2026-10-01" ], body.values_at("color", "position", "default_feeding_kind", "birthday")
  end

  test "登録時に、いつもの種類を選べる" do
    post "/v1/children", params: { child: { name: "みどり", default_feeding_kind: "mixed" } }, headers: auth_headers, as: :json

    assert_equal "mixed", response.parsed_body["default_feeding_kind"]
  end

  test "5人目は登録できない" do
    2.times { |i| families(:ours).children.create!(name: "子#{i}") }

    post "/v1/children", params: { child: { name: "5人目" } }, headers: auth_headers, as: :json

    assert_response :unprocessable_content
    assert_equal [ "too_many_children" ], response.parsed_body.dig("error", "details", "family")
  end

  test "名前がなければ、エラーの種類を返す" do
    post "/v1/children", params: { child: { name: " " } }, headers: auth_headers, as: :json

    assert_response :unprocessable_content
    assert_equal [ "blank" ], response.parsed_body.dig("error", "details", "name")
  end

  test "名前・色・いつもの種類を変える" do
    patch "/v1/children/#{children(:younger).id}",
          params: { child: { name: "ももか", color: "purple", default_feeding_kind: "breast" } }, headers: auth_headers, as: :json

    assert_response :ok
    assert_equal [ "ももか", "purple", "breast" ], children(:younger).reload.slice(:name, :color, :default_feeding_kind).values
  end

  test "並び順を変えると、入れ替わる" do
    patch "/v1/children/#{children(:younger).id}", params: { child: { position: 0 } }, headers: auth_headers, as: :json

    assert_response :ok
    assert_equal %w[もも あお], families(:ours).children.reload.map(&:name)
  end

  test "並び順と他の項目を一緒に変えて、他の項目が不正なら、並び順も変わらない" do
    patch "/v1/children/#{children(:younger).id}", params: { child: { position: 0, name: "" } }, headers: auth_headers, as: :json

    assert_response :unprocessable_content
    assert_equal 1, children(:younger).reload.position
  end

  test "並び順が整数でなければ 422" do
    patch "/v1/children/#{children(:younger).id}", params: { child: { position: "first" } }, headers: auth_headers, as: :json

    assert_response :unprocessable_content
  end

  test "削除すると、その子の記録も消える" do
    event_id = feeding_events(:elder_morning).id

    delete "/v1/children/#{children(:elder).id}", headers: auth_headers

    assert_response :no_content
    assert_not FeedingEvent.exists?(event_id)
  end

  test "最後の1人は削除できない" do
    delete "/v1/children/#{children(:others_child).id}", headers: auth_headers(users(:other_parent))

    assert_response :unprocessable_content
    assert_equal [ "last_child" ], response.parsed_body.dig("error", "details", "base")
  end
end
