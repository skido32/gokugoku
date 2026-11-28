# 自分の家族(F-FAM-1)
class V1::FamilyController < ApplicationController
  include FamilyScoped

  def show
    render json: family_json(current_family)
  end

  def update
    current_family.update!(params.expect(family: %i[name]))
    render json: family_json(current_family)
  end
end
