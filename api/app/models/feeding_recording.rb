# 1回のタップを記録する(F-FEED-1〜10, design.md 4.1〜4.3)。
# 子どもの数だけ記録を作り、同じ operation_id で束ねる。同じ client_request_id の再送には、既存の記録を返す
class FeedingRecording
  include ActiveModel::Validations

  Result = Data.define(:events, :created) do
    def operation_id = events.first.operation_id

    # 同じ子に、他の人が近い時刻に記録していたら知らせる(拒否はしない)
    def warnings
      events.reject(&:deleted?).filter_map do |event|
        other = event.nearby_by_others.includes(:recorded_by).order(fed_at: :desc).first
        next if other.nil?

        { code: "possibly_duplicate", child_id: event.child_id, by: { name: other.recorded_by&.name },
          seconds_ago: (event.fed_at - other.fed_at).abs.to_i }
      end
    end
  end

  MAX_CHILDREN = Child::MAX_PER_FAMILY

  attr_reader :child_ids

  validate do
    errors.add(:child_ids, :invalid) unless child_ids.size.between?(1, MAX_CHILDREN) && child_ids.uniq.size == child_ids.size
  end

  def initialize(family:, user:, client_request_id:, child_ids:, fed_at: nil, kind: nil, amount_ml: nil)
    @family = family
    @user = user
    @client_request_id = client_request_id
    @child_ids = Array(child_ids)
    @fed_at = fed_at
    @kind = kind
    @amount_ml = amount_ml
  end

  # 子どもが家族にいなければ ActiveRecord::RecordNotFound、入力が不正なら ActiveModel::ValidationError か
  # ActiveRecord::RecordInvalid
  def call
    existing = existing_events
    return Result.new(events: existing, created: false) if existing.any?

    children = find_children
    events = FeedingEvent.transaction { create_events(children) } # 一部の子だけ記録される状態を作らない
    delete_expired
    Result.new(events:, created: true)
  rescue ActiveRecord::RecordNotUnique
    # 検索と登録の間に、同じリクエストが割り込んだ。最後の守りは DB の一意制約(design.md 4.1)
    Result.new(events: existing_events, created: false)
  end

  private
    # 論理削除した記録も返す(取り消した操作の再送で、記録を復活させない)
    def existing_events
      @family.feeding_events.where(client_request_id: @client_request_id).includes(:recorded_by).order(:created_at, :id).to_a
    end

    def find_children
      validate!
      children = @family.children.where(id: @child_ids).to_a
      raise ActiveRecord::RecordNotFound if children.size != @child_ids.size # 他の家族の子どもは 404

      children.sort_by(&:position)
    end

    def create_events(children)
      operation_id = SecureRandom.uuid # サーバーが生成する(design.md 4.2)
      fed_at = FeedingEvent.normalize_fed_at(@fed_at)
      children.map do |child|
        @family.feeding_events.create!(
          child:, recorded_by: @user, fed_at:, operation_id:, client_request_id: @client_request_id,
          kind: @kind.presence || child.default_feeding_kind, # 省略したら、子どもごとのいつもの種類
          amount_ml: @amount_ml
        )
      end
    end

    # 記録するときにも、その家族の保持期間を過ぎた記録を消す(掃除が止まったときの守り。design.md 4.10)
    def delete_expired
      @family.feeding_events.where(fed_at: ...(Time.current - FeedingEvent::RETENTION)).delete_all
    end
end
