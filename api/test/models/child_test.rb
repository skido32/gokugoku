require "test_helper"

class ChildTest < ActiveSupport::TestCase
  test "使われていない色と位置を、順に割り当てる" do
    third = families(:ours).children.create!(name: "みどり")

    assert_equal "green", third.color
    assert_equal 2, third.position
  end

  test "空いた位置を埋める" do
    children(:elder).destroy!

    child = families(:ours).children.create!(name: "あたらしい子")

    assert_equal 0, child.position
    assert_equal "blue", child.color
  end

  test "名前は必須で、20文字まで" do
    family = families(:ours)

    assert_not family.children.build(name: " ").valid?
    assert family.children.build(name: "あ" * 20).valid?
    assert_not family.children.build(name: "あ" * 21).valid?
  end

  test "いつもの種類の既定はミルクで、ミルク・母乳・混合から選べる" do
    child = families(:ours).children.create!(name: "みどり")

    assert_equal "formula", child.default_feeding_kind
    %w[breast mixed].each do |kind|
      child.default_feeding_kind = kind
      assert child.valid?, kind
    end
  end

  test "いつもの種類は、決められた値だけ(DB でも守る)" do
    child = children(:elder)
    child.default_feeding_kind = "juice"

    assert_not child.valid?
    assert_raises(ActiveRecord::StatementInvalid) do
      child.save!(validate: false)
    end
  end

  test "色は決められた名前だけ" do
    child = children(:elder)
    child.color = "#ff0000"

    assert_not child.valid?
  end

  test "子どもは4人まで" do
    family = families(:ours)
    2.times { |i| family.children.create!(name: "子#{i}") }

    fifth = family.children.build(name: "5人目")

    assert_not fifth.valid?
    assert fifth.errors.added?(:family, :too_many_children, count: Child::MAX_PER_FAMILY)
  end

  test "DB でも、位置は 0〜3 に限られ、4人を超えられない" do
    child = families(:ours).children.build(name: "5人目", color: "green", position: 4)

    assert_raises(ActiveRecord::StatementInvalid) do
      child.save!(validate: false)
    end
  end

  test "同じ家族で位置は重複できない" do
    child = families(:ours).children.build(name: "重複", color: "green", position: 0)

    assert_raises(ActiveRecord::RecordNotUnique) do
      Child.transaction do
        child.save!(validate: false)
        # 一意制約は遅延評価なので、ここで検証させる
        Child.connection.execute("SET CONSTRAINTS ALL IMMEDIATE")
      end
    end
  end

  test "並べ替えでは、トランザクションの中で位置を入れ替えられる" do
    elder, younger = children(:elder), children(:younger)

    Child.transaction do
      elder.update!(position: 1)
      younger.update!(position: 0)
      Child.connection.execute("SET CONSTRAINTS ALL IMMEDIATE")
    end

    assert_equal %w[もも あお], families(:ours).children.reload.map(&:name)
  end

  test "子どもを削除すると、その子の記録も消える(F-CHILD-4)" do
    assert_difference -> { FeedingEvent.count }, -1 do
      children(:elder).destroy!
    end
  end

  test "家族の中で、色は重ねられない" do
    child = children(:younger)
    child.color = children(:elder).color

    assert_not child.valid?
    assert child.errors.added?(:color, :taken, value: "blue")
  end

  test "生年月日は任意で、未来の日付は不可(今日は家族のタイムゾーンで決める)" do
    child = children(:elder)
    # 日本の 2026-11-29 08:00 は、UTC ではまだ 11-28
    travel_to Time.zone.parse("2026-11-28T23:00:00Z") do
      child.birthday = Date.new(2026, 11, 29)
      assert child.valid?

      child.birthday = Date.new(2026, 11, 30)
      assert_not child.valid?
    end

    child.birthday = nil
    assert child.valid?
  end

  test "並び順を変えると、移動先の子と位置を入れ替える" do
    children(:elder).move_to!(1)

    assert_equal 1, children(:elder).reload.position
    assert_equal 0, children(:younger).reload.position
  end

  test "空いている位置へは、そのまま移る" do
    children(:elder).move_to!(3)

    assert_equal 3, children(:elder).reload.position
    assert_equal 1, children(:younger).reload.position
  end

  test "範囲外の位置には移れず、何も変わらない" do
    assert_raises(ActiveRecord::RecordInvalid) { children(:elder).move_to!(4) }

    assert_equal 0, children(:elder).reload.position
  end

  test "削除すると、その子の記録も消え、残った子の位置を詰める" do
    event = feeding_events(:elder_morning)

    children(:elder).remove!

    assert_not FeedingEvent.exists?(event.id)
    assert_equal 0, children(:younger).reload.position
  end

  test "最後の1人は削除できない" do
    child = children(:others_child)

    assert_raises(ActiveRecord::RecordInvalid) { child.remove! }
    assert child.errors.added?(:base, :last_child)
    assert Child.exists?(child.id)
  end
end
