# 認可の単位は家族(design.md 4.8)。リソースは必ず current_family から辿る
module FamilyScoped
  extend ActiveSupport::Concern

  private
    # 家族に入っていなければ 404
    def current_membership
      @current_membership ||= current_user.membership || raise(ActiveRecord::RecordNotFound)
    end

    def current_family
      current_membership.family
    end

    def family_json(family)
      {
        id: family.id,
        name: family.name,
        time_zone: family.time_zone,
        members: family_members_json(family)
      }
    end

    # last_used_at は、古いアカウント(端末をなくした人)を見分けるため(F-FAM-6)。1日単位でしか更新しない
    def family_members_json(family)
      memberships = family.memberships.includes(:user).order(:created_at, :id).to_a
      last_used = Session.active.where(user_id: memberships.map(&:user_id)).group(:user_id).maximum(:last_used_at)
      memberships.map do |membership|
        { id: membership.id, user: { id: membership.user_id, name: membership.user.name }, last_used_at: last_used[membership.user_id] }
      end
    end

    # 家族を作る・参加する前の確認(F-FAM-1, F-FAM-5)
    def ensure_ready_to_join
      if current_user.membership
        render_error :conflict, "already_in_family"
      elsif current_user.name.blank?
        render_error :unprocessable_content, "name_required"
      end
    end
end
