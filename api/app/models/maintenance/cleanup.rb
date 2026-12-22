# 使われなくなった家族と、不要になったデータ・認証情報を消す(design.md 4.10、ADR 0004、ADR 0006)。
# 外からの定期実行(bin/rails maintenance:cleanup)で1日1回動かす。何度流しても結果は同じ。
class Maintenance::Cleanup
  BATCH_SIZE = 1_000

  def self.call(now: Time.current, batch_size: BATCH_SIZE)
    new(now:, batch_size:).call
  end

  def initialize(now:, batch_size:)
    @now = now
    @batch_size = batch_size
  end

  # 消した件数を返す(ログには件数だけを出し、個人情報は出さない)
  def call
    {
      families: delete_in_batches(Family.inactive(now: @now)),
      feeding_events: delete_in_batches(FeedingEvent.where(deleted_at: ...(@now - FeedingEvent::DELETED_GRACE))),
      sessions: delete_in_batches(Session.where.not(revoked_at: nil)),
      transfer_codes: delete_in_batches(TransferCode.where.not(used_at: nil).or(TransferCode.where(expires_at: ..@now))),
      invitations: delete_in_batches(Invitation.where.not(accepted_at: nil).or(Invitation.where(expires_at: ..@now))),
      users: delete_in_batches(User.abandoned(now: @now))
    }
  end

  private
    def delete_in_batches(relation)
      relation.in_batches(of: @batch_size).sum(&:delete_all)
    end
end
