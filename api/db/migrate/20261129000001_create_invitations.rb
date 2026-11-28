# 家族への招待コード(F-FAM-3)。コードの平文は持たず、HMAC だけを保存する
class CreateInvitations < ActiveRecord::Migration[8.1]
  def change
    create_table :invitations, id: :uuid do |t|
      t.references :family, type: :uuid, null: false, foreign_key: { on_delete: :cascade }
      # 招待した人。参加の確認画面に呼び名を出す。利用者が削除されたら NULL
      t.references :invited_by, type: :uuid, foreign_key: { to_table: :users, on_delete: :nullify }
      t.string :code_digest, null: false, limit: 64
      t.datetime :expires_at, null: false
      t.datetime :accepted_at
      t.timestamps

      t.index :code_digest, unique: true
    end
  end
end
