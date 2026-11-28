# 招待コードを発行する。家族の誰でも発行できる(F-FAM-3, design.md 4.8)
class V1::FamilyInvitationsController < ApplicationController
  include FamilyScoped

  rate_limit to: 10, within: 1.hour, by: -> { current_user.id }, with: -> { render_rate_limited }

  def create
    return render_error(:unprocessable_content, "family_full") if current_family.full?

    invitation = Invitation.issue!(current_family, invited_by: current_user)
    render json: { code: invitation.code, expires_at: invitation.expires_at }, status: :created
  end
end
