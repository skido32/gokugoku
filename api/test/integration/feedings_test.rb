require "test_helper"

class FeedingsTest < ActionDispatch::IntegrationTest
  def post_feeding(headers: auth_headers, **body)
    post "/v1/feedings", params: { client_request_id: SecureRandom.uuid, child_ids: [ children(:elder).id ], **body },
                         headers:, as: :json
  end

  test "1回のタップで、確認なしに記録する(201)" do
    post_feeding

    assert_response :created
    body = response.parsed_body
    assert_equal 1, body["feedings"].size
    feeding = body["feedings"].first
    assert_equal [ children(:elder).id, "formula", nil, false ], feeding.values_at("child_id", "kind", "amount_ml", "deleted")
    assert_equal({ "id" => users(:papa).id, "name" => "パパ" }, feeding["recorded_by"])
    assert_equal [], body["warnings"]
  end

  test "「ふたり」を記録し、操作単位の取り消しで2件とも消える" do
    post_feeding(child_ids: [ children(:elder).id, children(:younger).id ])
    operation_id = response.parsed_body["operation_id"]
    assert_equal 2, FeedingEvent.active.where(operation_id:).count

    delete "/v1/feedings/operations/#{operation_id}", headers: auth_headers

    assert_response :no_content
    assert_equal 0, FeedingEvent.active.where(operation_id:).count
  end

  test "同じリクエストを2回送っても、記録は1件のまま(2回目は 200 で同じ内容)" do
    post_feeding(client_request_id: "retry-1")
    first = response.parsed_body

    assert_no_difference -> { FeedingEvent.count } do
      post_feeding(client_request_id: "retry-1")
    end

    assert_response :ok
    assert_equal first, response.parsed_body
  end

  test "取り消しは、2回目も 204(冪等)" do
    post_feeding
    operation_id = response.parsed_body["operation_id"]

    2.times do
      delete "/v1/feedings/operations/#{operation_id}", headers: auth_headers
      assert_response :no_content
    end
  end

  test "存在しない操作の取り消しは 404" do
    delete "/v1/feedings/operations/#{SecureRandom.uuid}", headers: auth_headers
    assert_response :not_found

    delete "/v1/feedings/operations/not-a-uuid", headers: auth_headers
    assert_response :not_found
  end

  test "他の人が5分以内に記録済みなら、記録した上で知らせる" do
    post_feeding(headers: auth_headers(users(:mama)), fed_at: 2.minutes.ago.iso8601)

    post_feeding

    assert_response :created
    warning = response.parsed_body["warnings"].first
    assert_equal [ "possibly_duplicate", children(:elder).id, "ママ" ], [ warning["code"], warning["child_id"], warning.dig("by", "name") ]
  end

  test "入力が不正なら、エラーの種類を返す" do
    [
      [ { amount_ml: 501 }, "amount_ml" ],
      [ { kind: "juice" }, "kind" ],
      [ { fed_at: 10.minutes.from_now.iso8601 }, "fed_at" ],
      [ { fed_at: "yesterday" }, "fed_at" ],
      [ { child_ids: [] }, "child_ids" ]
    ].each do |body, field|
      assert_no_difference -> { FeedingEvent.count } do
        post_feeding(**body)
      end
      assert_response :unprocessable_content
      assert response.parsed_body.dig("error", "details", field), field
    end
  end

  test "client_request_id がなければ 422" do
    post "/v1/feedings", params: { child_ids: [ children(:elder).id ] }, headers: auth_headers, as: :json

    assert_response :unprocessable_content
  end

  test "種類・量・時刻を直す。母乳に変えると量は空になる" do
    event = feeding_events(:elder_morning)
    fed_at = 4.hours.ago.change(usec: 0)

    patch "/v1/feedings/#{event.id}", params: { feeding: { kind: "mixed", amount_ml: 40, fed_at: fed_at.iso8601 } }, headers: auth_headers, as: :json
    assert_response :ok
    assert_equal [ "mixed", 40, fed_at ], event.reload.values_at(:kind, :amount_ml, :fed_at)

    patch "/v1/feedings/#{event.id}", params: { feeding: { kind: "breast" } }, headers: auth_headers, as: :json
    assert_response :ok
    assert_nil response.parsed_body["amount_ml"]
  end

  test "取り消した記録は直せない(404)" do
    event = feeding_events(:elder_morning)
    event.update!(deleted_at: Time.current)

    patch "/v1/feedings/#{event.id}", params: { feeding: { amount_ml: 100 } }, headers: auth_headers, as: :json

    assert_response :not_found
  end

  test "1件だけ削除する。2回目も 204" do
    event = feeding_events(:elder_morning)

    2.times do
      delete "/v1/feedings/#{event.id}", headers: auth_headers
      assert_response :no_content
    end
    assert event.reload.deleted?
  end
end
