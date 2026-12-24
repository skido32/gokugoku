class Family < ApplicationRecord
  NAME_MAX_LENGTH = 30
  MAX_MEMBERS = 6 # F-FAM-4
  INACTIVE_AFTER = 1.year # 家族の誰もこの間使わなければ、家族ごと消す(F-DATA-3、ADR 0006)

  has_many :memberships, dependent: nil # 子テーブルは DB の ON DELETE CASCADE で消す
  has_many :users, through: :memberships
  has_many :children, -> { order(:position) }, dependent: nil, inverse_of: :family
  has_many :feeding_events, dependent: nil
  has_many :invitations, dependent: nil

  # 作ってから1年たち、メンバーの誰もこの1年使っていない家族。子ども・記録・招待は DB の ON DELETE CASCADE で消える
  scope :inactive, ->(now: Time.current) {
    threshold = now - INACTIVE_AFTER
    recently_used = Membership.joins(user: :sessions).where(sessions: { last_used_at: threshold.. }).select(:family_id)
    where(created_at: ...threshold).where.not(id: recently_used)
  }

  normalizes :name, with: ->(name) { name.strip }

  validates :name, presence: true, length: { maximum: NAME_MAX_LENGTH }
  validates :time_zone, inclusion: { in: ->(_) { TZInfo::Timezone.all_identifiers } }

  def full?
    memberships.count >= MAX_MEMBERS
  end
end
