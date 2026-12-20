# 子どもの生年月日を預からない(spec.md F-CHILD-1)。使う機能がなく、保存しているだけだったため
class RemoveBirthdayFromChildren < ActiveRecord::Migration[8.1]
  def change
    remove_column :children, :birthday, :date
  end
end
