class Membership < ApplicationRecord
  belongs_to :user
  belongs_to :family

  self.ignored_columns += [ "role" ] # 役割はなくした(F-FAM-2)。列は次の変更で消す

  validate :family_has_room, on: :create

  # 家族から抜ける(外される・退出する。F-FAM-6)。
  # 最後の1人が抜けたら、家族と子ども・記録をすべて消す(F-DATA-2 と同じ扱い)
  def withdraw!
    transaction do
      family.lock! # 同時に抜けて、誰もいない家族が残るのを防ぐ
      destroy!
      family.destroy! if family.memberships.none?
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
