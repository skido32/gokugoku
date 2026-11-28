require "test_helper"

class FamilyMembershipsTest < ActionDispatch::IntegrationTest
  test "オーナーはメンバーを外せる" do
    delete "/v1/family/memberships/#{memberships(:mama).id}", headers: auth_headers(users(:papa))

    assert_response :no_content
    assert_nil users(:mama).reload.membership
  end

  test "メンバーは自分で退出できる" do
    delete "/v1/family/memberships/#{memberships(:mama).id}", headers: auth_headers(users(:mama))

    assert_response :no_content
    assert_nil users(:mama).reload.membership
  end

  test "メンバーは他の人を外せない" do
    delete "/v1/family/memberships/#{memberships(:papa).id}", headers: auth_headers(users(:mama))

    assert_response :forbidden
    assert users(:papa).reload.membership
  end

  test "オーナーが退出すると、残った人がオーナーになる" do
    delete "/v1/family/memberships/#{memberships(:papa).id}", headers: auth_headers(users(:papa))

    assert_response :no_content
    assert memberships(:mama).reload.owner?
  end

  test "他の家族の所属は 404(存在を知らせない)" do
    delete "/v1/family/memberships/#{memberships(:other_parent).id}", headers: auth_headers(users(:papa))

    assert_response :not_found
    assert users(:other_parent).reload.membership
  end
end
