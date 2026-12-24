# メンバーを外す / 自分で退出する(F-FAM-6)
class V1::FamilyMembershipsController < ApplicationController
  include FamilyScoped

  def destroy
    # 家族の誰でも、自分もほかの人も外せる(端末をなくした人の古いアカウントを外せるように)
    current_family.memberships.find(params[:id]).withdraw! # 他の家族の所属は 404
    head :no_content
  end
end
