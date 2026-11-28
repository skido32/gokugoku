class Child < ApplicationRecord
  NAME_MAX_LENGTH = 20
  MAX_PER_FAMILY = 4 # F-CHILD-3
  COLORS = %w[blue pink green orange purple yellow].freeze

  belongs_to :family, inverse_of: :children
  has_many :feeding_events, dependent: nil # DB の ON DELETE CASCADE で消す(F-CHILD-4)

  normalizes :name, with: ->(name) { name.strip }

  before_validation :assign_color_and_position, on: :create

  validates :name, presence: true, length: { maximum: NAME_MAX_LENGTH }
  validates :color, inclusion: { in: COLORS }, uniqueness: { scope: :family_id } # 色で見分けるため、家族内で重ねない
  # いつもの種類。ボタンで記録するときに使う(F-CHILD-5, F-FEED-3)
  validates :default_feeding_kind, inclusion: { in: FeedingEvent::KINDS }
  validates :position, numericality: { only_integer: true, in: 0...MAX_PER_FAMILY }
  validate :family_has_room, on: :create
  validate :birthday_not_in_future

  # 並び順を変える。移動先に他の子がいれば、位置を入れ替える(一意制約は遅延評価なので、入れ替えられる)
  def move_to!(new_position)
    transaction do
      family.lock!
      sibling = family.children.where.not(id:).find_by(position: new_position)
      sibling&.update!(position:)
      update!(position: new_position)
    end
  end

  # 削除する。その子の記録も消える(DB の ON DELETE CASCADE)。残った子の位置を詰める。
  # 子どもは1人以上(F-CHILD-3)なので、最後の1人は消せない
  def remove!
    transaction do
      family.lock!
      siblings = family.children.where.not(id:).order(:position).to_a
      if siblings.empty?
        errors.add(:base, :last_child)
        raise ActiveRecord::RecordInvalid, self
      end

      destroy!
      siblings.each_with_index { |sibling, index| sibling.update!(position: index) if sibling.position != index }
    end
  end

  private
    # 家族の中で使われていない色と位置を、順に割り当てる(F-CHILD-2)
    def assign_color_and_position
      return if family.nil?

      siblings = Child.where(family_id: family.id).to_a
      self.color ||= (COLORS - siblings.map(&:color)).first || COLORS[siblings.size % COLORS.size]
      self.position ||= ((0...MAX_PER_FAMILY).to_a - siblings.map(&:position)).first
    end

    # 「今日」は家族のタイムゾーンで決める(UTC だと、日本の朝に今日の日付が未来扱いになる)
    def birthday_not_in_future
      return if birthday.nil? || family.nil?

      errors.add(:birthday, :in_future) if birthday > Time.current.in_time_zone(family.time_zone).to_date
    end

    def family_has_room
      return if family.nil?

      # DB でも、position の範囲(0〜3)と家族内の一意制約で、4人を超えないことを保証している
      if Child.where(family_id: family.id).count >= MAX_PER_FAMILY
        errors.add(:family, :too_many_children, count: MAX_PER_FAMILY)
      end
    end
end
