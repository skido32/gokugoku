require "test_helper"

class FamiliesTest < ActionDispatch::IntegrationTest
  setup do
    users(:newcomer).update!(name: "ママ")
  end

  test "家族を作ると、作った人がメンバーになる" do
    post "/v1/families", params: { family: { name: "うち", children: [ { name: "あお" } ] } }, headers: auth_headers(users(:newcomer)), as: :json

    assert_response :created
    body = response.parsed_body
    assert_equal "うち", body["name"]
    assert_equal "Asia/Tokyo", body["time_zone"]
    assert_equal [ users(:newcomer).id ], body["members"].map { |m| m.dig("user", "id") }
  end

  test "子どもも一緒に作り、並べた順に色と位置を割り当てる" do
    children = [ { name: "あお" }, { name: "もも", default_feeding_kind: "mixed" } ]
    post "/v1/families", params: { family: { name: "うち", time_zone: "America/New_York", children: } },
                         headers: auth_headers(users(:newcomer)), as: :json

    assert_response :created
    family = Family.find(response.parsed_body["id"])
    assert_equal "America/New_York", family.time_zone
    assert_equal [ [ "あお", "blue", 0, "formula" ], [ "もも", "pink", 1, "mixed" ] ],
                 family.children.map { [ it.name, it.color, it.position, it.default_feeding_kind ] }
  end

  test "子どもがいないと、家族を作らない(子どもは1人以上)" do
    [ { name: "うち" }, { name: "うち", children: [] } ].each do |family|
      assert_no_difference %w[Family.count Membership.count] do
        post "/v1/families", params: { family: }, headers: auth_headers(users(:newcomer)), as: :json
      end
      assert_response :unprocessable_content
      assert_equal [ "blank" ], response.parsed_body.dig("error", "details", "children")
    end
  end

  test "子どもの1人が不正なら、家族も所属も子どもも作らない" do
    children = [ { name: "あお" }, { name: "" } ]
    assert_no_difference %w[Family.count Membership.count Child.count] do
      post "/v1/families", params: { family: { name: "うち", children: } }, headers: auth_headers(users(:newcomer)), as: :json
    end
    assert_response :unprocessable_content
    assert_equal [ "blank" ], response.parsed_body.dig("error", "details", "name")
  end

  test "子どもが5人以上なら、作らない" do
    children = Array.new(5) { |i| { name: "子#{i}" } }
    assert_no_difference %w[Family.count Child.count] do
      post "/v1/families", params: { family: { name: "うち", children: } }, headers: auth_headers(users(:newcomer)), as: :json
    end
    assert_response :unprocessable_content
  end

  test "呼び名がないと、家族を作れない" do
    users(:newcomer).update!(name: nil)

    assert_no_difference -> { Family.count } do
      post "/v1/families", params: { family: { name: "うち", children: [ { name: "あお" } ] } }, headers: auth_headers(users(:newcomer)), as: :json
    end
    assert_response :unprocessable_content
    assert_equal "name_required", response.parsed_body.dig("error", "code")
  end

  test "すでに家族に入っていると、作れない(1つの家族にだけ所属)" do
    assert_no_difference -> { Family.count } do
      post "/v1/families", params: { family: { name: "2つ目", children: [ { name: "あお" } ] } }, headers: auth_headers(users(:papa)), as: :json
    end
    assert_response :conflict
    assert_equal "already_in_family", response.parsed_body.dig("error", "code")
  end

  test "家族名が不正なら、家族も所属も作らない" do
    assert_no_difference %w[Family.count Membership.count] do
      post "/v1/families", params: { family: { name: "あ" * 31, children: [ { name: "あお" } ] } }, headers: auth_headers(users(:newcomer)), as: :json
    end
    assert_response :unprocessable_content
  end

  test "自分の家族とメンバーを返す" do
    get "/v1/family", headers: auth_headers(users(:mama))

    assert_response :ok
    assert_equal families(:ours).id, response.parsed_body["id"]
    assert_equal %w[パパ ママ].sort, response.parsed_body["members"].map { |m| m.dig("user", "name") }.sort
  end

  test "メンバーごとに、最後に使った時刻を返す(使っていない端末は含めない)" do
    papa_session = travel_to(12.days.ago) { Session.start!(users(:papa)) }
    travel_to(3.days.ago) { Session.start!(users(:papa)) }.revoke!

    get "/v1/family", headers: auth_headers(users(:mama))

    last_used = response.parsed_body["members"].to_h { |m| [ m.dig("user", "name"), m["last_used_at"] ] }
    assert_equal papa_session.last_used_at.as_json, last_used["パパ"]
    assert_in_delta Time.current, Time.zone.parse(last_used["ママ"]), 5.seconds
  end

  test "家族名を変える" do
    patch "/v1/family", params: { family: { name: "あおともも" } }, headers: auth_headers(users(:mama)), as: :json

    assert_response :ok
    assert_equal "あおともも", families(:ours).reload.name
  end

  test "家族に入っていなければ 404" do
    get "/v1/family", headers: auth_headers(users(:newcomer))

    assert_response :not_found
  end
end
