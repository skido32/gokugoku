# ホーム(F-VIEW-1〜6)。5秒ごとのポーリングで呼ばれるため、変化がなければ 304 を返す(design.md 4.4)
class V1::DashboardsController < ApplicationController
  include FamilyScoped
  include JsonRendering

  def show
    dashboard = Dashboard.new(current_family)
    return unless stale?(etag: dashboard.cache_key)

    render json: {
      server_time: dashboard.now,
      children: dashboard.children.map do |child|
        last = dashboard.last_feedings[child.id]
        child_json(child).merge(
          last_feeding: last && feeding_json(last),
          amount_suggestions: dashboard.amount_suggestions[child.id]
        )
      end,
      recent_feedings: dashboard.recent_feedings.map { feeding_json(it) },
      cursor: dashboard.cursor
    }
  end
end
