# Fly のプロキシが付ける X-Forwarded-For の一番右は、利用者ではなく、
# アプリ自身の入口のアドレス(共有 IPv4 か専用 IPv6)になる。
# それを取り除き、ActionDispatch::RemoteIp が利用者の IP を選べるようにする(docs/design.md 8章)。
# 残りの一番右は Fly が付けた利用者の IP なので、利用者が偽の値を送っても選ばれない。
class FlyForwardedFor
  HEADER = "HTTP_X_FORWARDED_FOR".freeze

  def initialize(app)
    @app = app
  end

  def call(env)
    if (value = env[HEADER])
      ips = value.split(",").map(&:strip).reject(&:empty?)
      ips.pop
      if ips.empty?
        env.delete(HEADER)
      else
        env[HEADER] = ips.join(", ")
      end
    end
    @app.call(env)
  end
end
