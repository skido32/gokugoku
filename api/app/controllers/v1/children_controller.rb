# 子ども(F-CHILD-1〜5)。必ず current_family から辿る(design.md 4.8)
class V1::ChildrenController < ApplicationController
  include FamilyScoped

  def index
    render json: { children: current_family.children.map { child_json(it) } }
  end

  def create
    child = current_family.with_lock do # 同時の登録で、4人の上限と位置の重なりを防ぐ
      current_family.children.create!(params.expect(child: %i[name birthday color default_feeding_kind]))
    end
    render json: child_json(child), status: :created
  end

  def update
    child = current_family.children.find(params[:id])
    attributes = params.expect(child: %i[name birthday color default_feeding_kind position])

    Child.transaction do
      child.move_to!(Integer(attributes.delete(:position))) if attributes.key?(:position)
      child.update!(attributes)
    end
    render json: child_json(child)
  rescue ArgumentError, TypeError
    render_error :unprocessable_content, "validation_failed", details: { position: [ "not_an_integer" ] }
  end

  def destroy
    current_family.children.find(params[:id]).remove!
    head :no_content
  end

  private
    def child_json(child)
      child.slice(:id, :name, :birthday, :color, :position, :default_feeding_kind)
    end
end
