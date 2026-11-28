# 授乳記録(F-FEED-1〜11)。必ず current_family から辿る(design.md 4.8)
class V1::FeedingsController < ApplicationController
  include FamilyScoped
  include JsonRendering

  # 履歴(F-VIEW-3)。cursor より古い記録を、新しい順に返す
  def index
    page = FeedingHistory.new(current_family).page(cursor: params[:cursor], limit: params.fetch(:limit, FeedingHistory::DEFAULT_LIMIT))
    render json: { feedings: page.events.map { feeding_json(it) }, cursor: page.cursor }
  rescue FeedingHistory::InvalidCursor
    render_error :unprocessable_content, "validation_failed", details: { cursor: [ "invalid" ] }
  end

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
end
