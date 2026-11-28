class ApplicationController < ActionController::API
  include Authentication

  rescue_from ActiveRecord::RecordNotFound, with: -> { render_error :not_found, "not_found" }
  rescue_from ActionController::ParameterMissing do |error|
    render_error :unprocessable_content, "validation_failed", details: { error.param => [ "is missing" ] }
  end
  rescue_from ActiveRecord::RecordInvalid do |error|
    render_validation_failed error.record
  end
  rescue_from ActiveModel::ValidationError do |error|
    render_validation_failed error.model
  end

  private
    # エラーの形式は design.md 3.1
    def render_error(status, code, message: nil, details: nil)
      body = { code:, message: message || Rack::Utils::HTTP_STATUS_CODES[Rack::Utils.status_code(status)] }
      body[:details] = details if details
      render json: { error: body }, status:
    end

    # メッセージではなく、エラーの種類(blank, too_long など)を返す。表示の文言はアプリが決める
    def render_validation_failed(record)
      details = record.errors.details.transform_values { |list| list.map { |detail| detail[:error] } }
      render_error :unprocessable_content, "validation_failed", details:
    end

    def render_rate_limited
      render_error :too_many_requests, "rate_limited"
    end
end
