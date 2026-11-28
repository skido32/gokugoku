# メンバーを外す / 自分で退出する(F-FAM-6)
class V1::FamilyMembershipsController < ApplicationController
  include FamilyScoped

  def destroy
    membership = current_family.memberships.find(params[:id]) # 他の家族の所属は 404

    if membership != current_membership && !current_membership.owner?
      return render_error :forbidden, "forbidden"
    end

    membership.withdraw!
    head :no_content
  end
end
