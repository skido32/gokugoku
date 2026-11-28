# 家族を作る。作った人がオーナーになる(F-FAM-1, F-FAM-2)
class V1::FamiliesController < ApplicationController
  include FamilyScoped

  before_action :ensure_ready_to_join

  def create
    family = Family.transaction do
      Family.create!(params.expect(family: %i[name time_zone])).tap do |created|
        created.memberships.create!(user: current_user, role: :owner)
      end
    end
    render json: family_json(family), status: :created
  end
end
