# 家族への招待コード。7日間有効で1回限り(F-FAM-3, design.md 2.2)
class Invitation < ApplicationRecord
  LENGTH = 8 # 約40ビット。有効期限、1回限り、回数制限と組み合わせて守る
  LIFETIME = 7.days

  belongs_to :family
  belongs_to :invited_by, class_name: "User", optional: true

  scope :usable, -> { where(accepted_at: nil).where("expires_at > ?", Time.current) }

  attr_reader :code # 平文は、発行した直後のこのオブジェクトにだけ残る

  def self.digest(code)
    SecretCode.digest(code, purpose: "invitation")
  end

  def self.find_usable(code)
    usable.find_by(code_digest: digest(code))
  end

  # 発行し直すと、その家族の古い未使用のコードは使えなくする
  def self.issue!(family, invited_by:)
    transaction do
      where(family:, accepted_at: nil).delete_all
      code = SecretCode.generate(LENGTH)
      create!(family:, invited_by:, code_digest: digest(code), expires_at: Time.current + LIFETIME).tap do |record|
        record.instance_variable_set(:@code, code)
      end
    end
  end

  # コードを使って家族に参加し、所属を返す。使えないコードなら nil。
  # 家族が満員なら ActiveRecord::RecordInvalid(コードは未使用のまま残る)
  def self.accept!(code, user:)
    transaction do
      invitation = usable.lock.find_by(code_digest: digest(code))
      next if invitation.nil?

      invitation.family.lock! # 同時の参加で、人数の上限を超えないように
      membership = invitation.family.memberships.create!(user:, role: :member)
      invitation.update!(accepted_at: Time.current)
      membership
    end
  end
end
