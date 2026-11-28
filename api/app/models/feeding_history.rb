# 家族の履歴を、新しい順にカーソル方式で返す(F-VIEW-3)。
# カーソルは (fed_at, id) の組で、同じ時刻の記録があっても漏れや重複が起きない
class FeedingHistory
  DEFAULT_LIMIT = 50
  MAX_LIMIT = 100

  UUID_FORMAT = /\A\h{8}-\h{4}-\h{4}-\h{4}-\h{12}\z/

  class InvalidCursor < StandardError; end

  Page = Data.define(:events, :cursor)

  def self.encode_cursor(event)
    Base64.urlsafe_encode64("#{event.fed_at.utc.iso8601(6)}|#{event.id}", padding: false)
  end

  def self.decode_cursor(cursor)
    fed_at, id = Base64.urlsafe_decode64(cursor.to_s).split("|", 2)
    raise InvalidCursor unless id.to_s.match?(UUID_FORMAT)

    [ Time.iso8601(fed_at.to_s), id ]
  rescue ArgumentError
    raise InvalidCursor
  end

  def initialize(family, now: Time.current)
    @family = family
    @now = now
  end

  # cursor より古い記録を、最大 limit 件。続きがなければ cursor は nil
  def page(cursor: nil, limit: DEFAULT_LIMIT)
    limit = limit.to_i.clamp(1, MAX_LIMIT)
    relation = scope
    if cursor
      fed_at, id = self.class.decode_cursor(cursor)
      relation = relation.where("(feeding_events.fed_at, feeding_events.id) < (?, ?)", fed_at, id)
    end

    events = relation.limit(limit + 1).to_a
    more = events.size > limit
    events = events.first(limit)
    Page.new(events:, cursor: more ? self.class.encode_cursor(events.last) : nil)
  end

  # ある時刻以降の記録すべて(ホームの直近24時間)
  def since(time)
    scope.where(fed_at: time..).to_a
  end

  private
    # 表示できるのは、取り消していない、保持期間内の記録だけ
    def scope
      @family.feeding_events.active
        .where(fed_at: (@now - FeedingEvent::RETENTION)..)
        .includes(:recorded_by)
        .order(fed_at: :desc, id: :desc)
    end
end
