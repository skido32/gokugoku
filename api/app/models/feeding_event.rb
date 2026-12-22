class FeedingEvent < ApplicationRecord
  AMOUNT_ML_RANGE = 0..500
  CLIENT_REQUEST_ID_MAX_LENGTH = 64
  # ミルク / 母乳 / 混合(母乳のあとにミルクを足す)
  KINDS = %w[formula breast mixed].freeze
  BACKFILL_LIMIT = 1.year # これより前の時刻は、打ち間違いとして受け付けない(F-DATA-4)
  DELETED_GRACE = 24.hours # 論理削除してから、物理削除するまで
  CLOCK_SKEW = 2.minutes # 端末の時計のずれとして許す、未来の時刻
  DUPLICATE_WINDOW = 5.minutes # 他の人の記録を「重複かも」と知らせる範囲(F-FEED-10)

  belongs_to :family
  belongs_to :child
  # 利用者が削除されると NULL になる(履歴は残す)。作成時は必須
  belongs_to :recorded_by, class_name: "User", optional: true

  enum :kind, KINDS.index_with(&:itself), validate: true

  # 母乳の量は記録しない(F-FEED-4)。母乳に変えたときも量を空にする。DB の CHECK でも保証している
  before_validation { self.amount_ml = nil if breast? }

  # 論理削除は default_scope にせず、明示的に絞り込む(design.md 4.6)
  scope :active, -> { where(deleted_at: nil) }

  validates :recorded_by, presence: true, on: :create
  validates :fed_at, :operation_id, presence: true
  validates :client_request_id, presence: true, length: { maximum: CLIENT_REQUEST_ID_MAX_LENGTH }
  validates :amount_ml, numericality: { only_integer: true, in: AMOUNT_ML_RANGE }, allow_nil: true
  validate :child_belongs_to_family
  validate :fed_at_within_bounds, if: :fed_at_changed?

  # 端末の時刻を受け入れる。少し未来(時計のずれ)はサーバー時刻に丸める(design.md 3.3)
  def self.normalize_fed_at(fed_at, now: Time.current)
    return now if fed_at.nil?
    return now if fed_at > now && fed_at <= now + CLOCK_SKEW

    fed_at
  end

  # 同じ子への、他の人の近い時刻の記録(F-FEED-10)
  def nearby_by_others
    FeedingEvent.active
      .where(family_id:, child_id:)
      .where.not(recorded_by_id:)
      .where(fed_at: (fed_at - DUPLICATE_WINDOW)..(fed_at + DUPLICATE_WINDOW))
      .where.not(id:)
  end

  def deleted?
    deleted_at.present?
  end

  private
    def fed_at_within_bounds
      return if fed_at.nil?

      now = Time.current
      if fed_at > now + CLOCK_SKEW
        errors.add(:fed_at, :in_future)
      elsif fed_at < now - BACKFILL_LIMIT
        errors.add(:fed_at, :too_old)
      end
    end

    # DB の複合外部キーでも保証している。ここでは分かりやすいエラーを返すため
    def child_belongs_to_family
      return if child.nil? || family_id.nil?

      errors.add(:child, :invalid) if child.family_id != family_id
    end
end
