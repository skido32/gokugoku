class Membership < ApplicationRecord
  belongs_to :user
  belongs_to :family

  enum :role, { owner: "owner", member: "member" }, validate: true

  validate :family_has_room, on: :create

  # 家族から抜ける(外される・退出する。F-FAM-6)。
  # オーナーが抜けたら、最も早く参加した人がオーナーを引き継ぐ。
  # 最後の1人が抜けたら、家族と子ども・記録をすべて消す(F-DATA-2 と同じ扱い)
  def withdraw!
    transaction do
      family.lock! # 同時に抜けて、オーナーがいなくなる・家族が残るのを防ぐ
      destroy!

      remaining = family.memberships.order(:created_at, :id)
      if remaining.none?
        family.destroy!
      elsif owner? && remaining.none?(&:owner?)
        remaining.first.update!(role: :owner)
      end
    end
  end

  private
    def family_has_room
      return if family.nil?

      if family.full?
        errors.add(:family, :full, count: Family::MAX_MEMBERS)
      end
    end
end
