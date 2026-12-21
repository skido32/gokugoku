# 家族の役割をなくした(spec.md F-FAM-2)。破壊的変更の2段階の2つ目。
# 1つ目(20261221000001)で、アプリは役割を読み書きしなくなっている
class RemoveRoleFromMemberships < ActiveRecord::Migration[8.1]
  def change
    remove_check_constraint :memberships, "role IN ('owner', 'member')", name: "memberships_role_check"
    remove_column :memberships, :role, :string
  end
end
