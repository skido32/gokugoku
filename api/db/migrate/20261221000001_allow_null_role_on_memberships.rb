# 家族の役割(オーナー・メンバー)をなくす(spec.md F-FAM-2)。破壊的変更の2段階の1つ目。
# まず NULL を許してアプリから読み書きしなくし、次の変更で列を消す(古い版のアプリサーバーが動いている間も、書き込みが通るように)
class AllowNullRoleOnMemberships < ActiveRecord::Migration[8.1]
  def change
    change_column_null :memberships, :role, true
  end
end
