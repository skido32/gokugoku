# 招待コードで家族に参加する(F-FAM-1〜5)。コードは URL に入れず、本文で受け取る
class V1::InvitationsController < ApplicationController
  include FamilyScoped

  # 総当たりを防ぐ(F-AUTH-5)。確認と参加で、回数を共有する
  rate_limit to: 5, within: 10.minutes, name: "ip", with: -> { render_rate_limited }
  rate_limit to: 5, within: 10.minutes, name: "user", by: -> { current_user.id }, with: -> { render_rate_limited }

  before_action :ensure_ready_to_join, only: :accept

  # 参加する前に、家族名と招待した人を確認する(参加の確認画面)
  def preview
    invitation = Invitation.find_usable(params.expect(:code))
    return render_invalid_code if invitation.nil?

    render json: {
      family: { name: invitation.family.name, members_count: invitation.family.memberships.count },
      invited_by: invitation.invited_by && { name: invitation.invited_by.name }
    }
  end

  def accept
    membership = Invitation.accept!(params.expect(:code), user: current_user)
    return render_invalid_code if membership.nil?

    render json: family_json(membership.family), status: :created
  rescue ActiveRecord::RecordInvalid => error
    raise unless error.record.errors.added?(:family, :full, count: Family::MAX_MEMBERS)

    render_error :unprocessable_content, "family_full"
  end

  private
    # 誤り・期限切れ・使用済みを区別しない(どれに当たったかを推測させない)
    def render_invalid_code
      render_error :unprocessable_content, "invalid_code"
    end
end
