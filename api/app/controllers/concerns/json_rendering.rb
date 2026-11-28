# API の応答の形(design.md 3.3)。複数のエンドポイントで同じ形を返すため、ここにまとめる
module JsonRendering
  extend ActiveSupport::Concern

  private
    def child_json(child)
      child.slice(:id, :name, :birthday, :color, :position, :default_feeding_kind)
    end

    def feeding_json(event)
      {
        id: event.id, operation_id: event.operation_id, child_id: event.child_id, fed_at: event.fed_at,
        kind: event.kind, amount_ml: event.amount_ml, deleted: event.deleted?,
        recorded_by: event.recorded_by && { id: event.recorded_by.id, name: event.recorded_by.name }
      }
    end
end
