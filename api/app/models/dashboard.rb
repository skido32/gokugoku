# ホームの表示に必要な情報をまとめる(F-VIEW-1〜6, design.md 3.3)
class Dashboard
  RECENT_WINDOW = 24.hours
  FREQUENT_WINDOW = 7.days # 「よく使う量」を数える期間(F-FEED-13)
  FREQUENT_LIMIT = 5
  AMOUNT_KINDS = %w[formula mixed].freeze # 量を持つ種類(母乳は持たない)

  attr_reader :now

  def initialize(family, now: Time.current)
    @family = family
    @now = now
  end

  def children
    @children ||= @family.children.to_a
  end

  def recent_feedings
    @recent_feedings ||= FeedingHistory.new(@family, now:).since(now - RECENT_WINDOW)
  end

  # 履歴の続き(24時間より前)を読むためのカーソル
  def cursor
    recent_feedings.last && FeedingHistory.encode_cursor(recent_feedings.last)
  end

  # 子どもごとの前回の授乳。記録がなければ含めない(「記録なし」)
  def last_feedings
    @last_feedings ||= active_events
      .select("DISTINCT ON (feeding_events.child_id) feeding_events.*")
      .order(:child_id, fed_at: :desc, id: :desc)
      .includes(:recorded_by)
      .index_by(&:child_id)
  end

  # { child_id => { "formula" => { last_ml:, frequent_ml: [] }, "mixed" => … } }
  def amount_suggestions
    @amount_suggestions ||= children.to_h do |child|
      [ child.id, AMOUNT_KINDS.index_with { |kind| amount_suggestion(child.id, kind) } ]
    end
  end

  # ポーリングで、変化がなければ 304 を返すための値(F-VIEW-5)。
  # 記録・子ども・メンバーの呼び名の変化と、24時間の窓が動くこと(10分単位)を反映する
  def cache_key
    events = @family.feeding_events
    [
      @family.id,
      events.maximum(:updated_at)&.to_f, events.count,
      @family.children.maximum(:updated_at)&.to_f, children.size,
      @family.users.maximum(:updated_at)&.to_f, @family.users.count,
      now.to_i / 10.minutes.to_i
    ]
  end

  private
    def active_events
      @family.feeding_events.active.where(fed_at: (now - FeedingEvent::RETENTION)..)
    end

    def amount_events
      active_events.where(kind: AMOUNT_KINDS).where.not(amount_ml: nil)
    end

    # 子ども・種類ごとの、量のある直近の記録の量
    def last_amounts
      @last_amounts ||= amount_events
        .select("DISTINCT ON (child_id, kind) child_id, kind, amount_ml")
        .order(:child_id, :kind, fed_at: :desc, id: :desc)
        .to_h { [ [ it.child_id, it.kind ], it.amount_ml ] }
    end

    # よく使う量は最大5つ。前回の量は必ず含め(量を変えた直後でも選べるように)、
    # 残りを直近7日間の回数の多い順に選んで、小さい順に並べる
    def amount_suggestion(child_id, kind)
      last_ml = last_amounts[[ child_id, kind ]]
      ranked = ranked_amounts[[ child_id, kind ]] || []
      { last_ml:, frequent_ml: [ last_ml, *ranked ].compact.uniq.first(FREQUENT_LIMIT).sort }
    end

    # 子ども・種類ごとの、直近7日間に記録した量(回数の多い順、同じ回数なら新しい順)
    def ranked_amounts
      @ranked_amounts ||= amount_events.where(fed_at: (now - FREQUENT_WINDOW)..)
        .group(:child_id, :kind, :amount_ml)
        .pluck(:child_id, :kind, :amount_ml, Arel.sql("COUNT(*)"), Arel.sql("MAX(fed_at)"))
        .group_by { |child_id, kind, *| [ child_id, kind ] }
        .transform_values { |rows| rows.sort_by { |*, count, latest| [ -count, -latest.to_f ] }.map { it[2] } }
    end
end
