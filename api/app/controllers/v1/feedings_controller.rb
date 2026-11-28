# 授乳記録(F-FEED-1〜11)。必ず current_family から辿る(design.md 4.8)
class V1::FeedingsController < ApplicationController
  include FamilyScoped

  def create
    attributes = params.permit(:client_request_id, :fed_at, :kind, :amount_ml, child_ids: [])
    params.require(:client_request_id)

    result = FeedingRecording.new(
      family: current_family, user: current_user,
      client_request_id: attributes[:client_request_id], child_ids: attributes[:child_ids],
      fed_at: parse_time(attributes[:fed_at]), kind: attributes[:kind], amount_ml: attributes[:amount_ml]
    ).call

    render json: { operation_id: result.operation_id, feedings: result.events.map { feeding_json(it) }, warnings: result.warnings },
           status: result.created ? :created : :ok
  end

  def update
    event = current_family.feeding_events.active.find(params[:id])
    attributes = params.expect(feeding: %i[kind amount_ml fed_at])
    attributes[:fed_at] = FeedingEvent.normalize_fed_at(parse_time(attributes[:fed_at])) if attributes.key?(:fed_at)

    event.update!(attributes)
    render json: feeding_json(event)
  end

  # 1件だけ削除する(履歴から。F-FEED-8)。削除済みでも 204
  def destroy
    event = current_family.feeding_events.find(params[:id])
    event.update!(deleted_at: Time.current) unless event.deleted?
    head :no_content
  end

  # 操作単位で取り消す(「全員」もまとめて。F-FEED-6)。削除済みでも 204
  def destroy_operation
    events = current_family.feeding_events.where(operation_id: params[:operation_id])
    raise ActiveRecord::RecordNotFound unless events.exists?

    now = Time.current
    events.active.update_all(deleted_at: now, updated_at: now)
    head :no_content
  end

  private
    def parse_time(value)
      return if value.blank?

      Time.iso8601(value)
    rescue ArgumentError
      record = FeedingEvent.new
      record.errors.add(:fed_at, :invalid)
      raise ActiveRecord::RecordInvalid, record
    end

    def feeding_json(event)
      {
        id: event.id, operation_id: event.operation_id, child_id: event.child_id, fed_at: event.fed_at,
        kind: event.kind, amount_ml: event.amount_ml, deleted: event.deleted?,
        recorded_by: event.recorded_by && { id: event.recorded_by.id, name: event.recorded_by.name }
      }
    end
end
