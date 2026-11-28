require "test_helper"

# 他の家族のデータに触れないこと(design.md 4.8)。エンドポイントを足したら、ここにも足す
class TenantIsolationTest < ActionDispatch::IntegrationTest
  test "自分の家族の情報だけを返し、他の家族の情報は含めない" do
    get "/v1/family", headers: auth_headers(users(:papa))

    assert_equal families(:ours).id, response.parsed_body["id"]
    assert_not_includes response.body, families(:others).name
    assert_not_includes response.body, users(:other_parent).name
  end

  test "家族名の変更は、自分の家族にだけ効く" do
    patch "/v1/family", params: { family: { name: "変更" } }, headers: auth_headers(users(:papa)), as: :json

    assert_equal "よその家族", families(:others).reload.name
  end

  test "招待コードは、自分の家族にだけ発行される" do
    post "/v1/family/invitations", headers: auth_headers(users(:papa))

    assert_equal families(:ours), Invitation.find_usable(response.parsed_body["code"]).family
  end

  test "他の家族の所属は外せない" do
    delete "/v1/family/memberships/#{memberships(:other_parent).id}", headers: auth_headers(users(:papa))

    assert_response :not_found
  end

  test "子どもの一覧は、自分の家族の子どもだけ" do
    get "/v1/children", headers: auth_headers(users(:papa))

    assert_not_includes response.parsed_body["children"].map { it["id"] }, children(:others_child).id
  end

  test "他の家族の子どもは、変更・削除できない(404)" do
    others_child = children(:others_child)

    patch "/v1/children/#{others_child.id}", params: { child: { name: "乗っ取り" } }, headers: auth_headers(users(:papa)), as: :json
    assert_response :not_found

    delete "/v1/children/#{others_child.id}", headers: auth_headers(users(:papa))
    assert_response :not_found

    assert_equal "よその子", others_child.reload.name
  end

  test "子どもの登録は、自分の家族にだけ効く" do
    post "/v1/children", params: { child: { name: "新しい子", family_id: families(:others).id } }, headers: auth_headers(users(:papa)), as: :json

    assert_equal families(:ours).id, Child.find(response.parsed_body["id"]).family_id
  end

  test "他の家族の子どもには記録できない(404、1件も作らない)" do
    assert_no_difference -> { FeedingEvent.count } do
      post "/v1/feedings", params: { client_request_id: "x", child_ids: [ children(:elder).id, children(:others_child).id ] },
                           headers: auth_headers(users(:papa)), as: :json
    end

    assert_response :not_found
  end

  test "他の家族の記録は、直す・削除する・取り消すことができない(404)" do
    others_event = FeedingEvent.create!(
      family: families(:others), child: children(:others_child), recorded_by: users(:other_parent),
      fed_at: 1.hour.ago, kind: :formula, amount_ml: 80, operation_id: SecureRandom.uuid, client_request_id: "others"
    )
    headers = auth_headers(users(:papa))

    patch "/v1/feedings/#{others_event.id}", params: { feeding: { amount_ml: 1 } }, headers:, as: :json
    assert_response :not_found
    delete("/v1/feedings/#{others_event.id}", headers:)
    assert_response :not_found
    delete("/v1/feedings/operations/#{others_event.operation_id}", headers:)
    assert_response :not_found

    assert_equal [ 80, nil ], others_event.reload.values_at(:amount_ml, :deleted_at)
  end

  test "他の家族と同じ client_request_id でも、他の家族の記録は返さない" do
    FeedingEvent.create!(
      family: families(:others), child: children(:others_child), recorded_by: users(:other_parent),
      fed_at: 1.hour.ago, kind: :formula, operation_id: SecureRandom.uuid, client_request_id: "shared-id"
    )

    post "/v1/feedings", params: { client_request_id: "shared-id", child_ids: [ children(:elder).id ] },
                         headers: auth_headers(users(:papa)), as: :json

    assert_response :created
    assert_equal [ children(:elder).id ], response.parsed_body["feedings"].map { it["child_id"] }
  end

  test "ダッシュボードと履歴に、他の家族の子ども・記録は出ない" do
    others_event = FeedingEvent.create!(
      family: families(:others), child: children(:others_child), recorded_by: users(:other_parent),
      fed_at: 1.minute.ago, kind: :formula, operation_id: SecureRandom.uuid, client_request_id: "others-recent"
    )
    headers = auth_headers(users(:papa))

    get("/v1/dashboard", headers:)
    assert_not_includes response.body, children(:others_child).id
    assert_not_includes response.body, others_event.id

    get("/v1/feedings", headers:)
    assert_not_includes response.parsed_body["feedings"].map { it["id"] }, others_event.id
  end

  test "他の家族の記録を指すカーソルを渡しても、自分の家族の記録しか返さない" do
    others_event = FeedingEvent.create!(
      family: families(:others), child: children(:others_child), recorded_by: users(:other_parent),
      fed_at: 1.minute.ago, kind: :formula, operation_id: SecureRandom.uuid, client_request_id: "others-cursor"
    )

    get "/v1/feedings", params: { cursor: FeedingHistory.encode_cursor(others_event) }, headers: auth_headers(users(:papa))

    assert_equal [ families(:ours).id ], response.parsed_body["feedings"].map { FeedingEvent.find(it["id"]).family_id }.uniq
  end
end
