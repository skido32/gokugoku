# 家族と子どもを、まとめて作る。作った人がオーナーになる(F-FAM-1, F-FAM-2, F-CHILD-1)。
# 子どもは1人以上(F-CHILD-3)なので、子どものいない家族が残らないよう、1つのトランザクションにする
class V1::FamiliesController < ApplicationController
  include FamilyScoped

  before_action :ensure_ready_to_join

  def create
    attributes = params.expect(family: [ :name, :time_zone, children: [ %i[name birthday default_feeding_kind] ] ])
    children = attributes.delete(:children)
    if children.blank?
      return render_error(:unprocessable_content, "validation_failed", details: { children: [ "blank" ] })
    end

    family = Family.transaction do
      Family.create!(attributes).tap do |created|
        created.memberships.create!(user: current_user, role: :owner)
        children.each { created.children.create!(it) } # 並べた順に、色と位置を割り当てる
      end
    end
    render json: family_json(family), status: :created
  end
end
