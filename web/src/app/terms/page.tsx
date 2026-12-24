import type { Metadata } from 'next';

import { ContactLines } from '@/components/ContactLines';
import { pageMetadata } from '@/lib/metadata';
import { ESTABLISHED_ON } from '@/lib/site';

export const metadata: Metadata = pageMetadata({ path: '/terms/', title: '利用規約', description: 'ゴクゴクを使うときの決まりごとです。' });

export default function Terms() {
  return (
    <main className="doc">
      <div className="doc-head">
        <h1 className="zen">利用規約</h1>
        <p className="muted">ゴクゴク(以下「このアプリ」)を使う前に、お読みください。このアプリを使い始めた時点で、この規約に同意したものとします。</p>
        <p className="muted" style={{ fontSize: 13 }}>
          制定日: {ESTABLISHED_ON}
        </p>
      </div>
      <section>
        <h2 className="zen">1. このアプリについて</h2>
        <p>このアプリは、子どもの授乳の時刻・種類・量を記録し、家族で共有するための道具です。料金は無料です。</p>
      </section>
      <section>
        <h2 className="zen">2. 医療的な判断はしません</h2>
        <div className="note-box">
          <p>このアプリは、授乳の量や間隔が適切かどうかを判断・助言しません。表示する経過時間や回数は、記録をもとにした目安です。</p>
          <p>子どもの体調や授乳について心配なことがあるときは、医師や助産師、自治体の窓口に相談してください。</p>
        </div>
      </section>
      <section>
        <h2 className="zen">3. 記録の管理</h2>
        <ul>
          <li>家族の誰も1年使わなかったときは、家族と記録が自動で消えます。消えた記録は戻せません</li>
          <li>引き継ぎコードや招待コードは、他の人に教えないでください。コードを知った人は、あなたの家族の記録を見られるようになります</li>
          <li>同じ家族のメンバーは、全員が記録を追加・修正・削除できます</li>
          <li>家族のメンバーは、誰でもほかのメンバーを家族から外せます。スマホをなくした人の古いアカウントを、残った人が外せるようにするためです</li>
        </ul>
      </section>
      <section>
        <h2 className="zen">4. 禁止事項</h2>
        <ul>
          <li>法令や公序良俗に反する使い方</li>
          <li>サーバーに過度な負荷をかける行為や、不正なアクセス</li>
          <li>他の人の家族に、許可なく入ろうとする行為</li>
          <li>このアプリの運営を妨げる行為</li>
        </ul>
      </section>
      <section>
        <h2 className="zen">5. 提供の変更・終了</h2>
        <p>運営者は、事前にお知らせしたうえで、このアプリの内容を変えたり、提供を終えたりすることがあります。提供を終えるときは、なるべく早くアプリやこのサイトでお知らせします。</p>
      </section>
      <section>
        <h2 className="zen">6. 免責</h2>
        <p>
          運営者は、このアプリを正しく動かすよう努めますが、不具合や通信の障害、データの消失が起きないことは保証できません。このアプリを使ったこと、または使えなかったことで生じた損害について、運営者の故意または重大な過失による場合を除き、責任を負いません。
        </p>
      </section>
      <section>
        <h2 className="zen">7. 規約の変更</h2>
        <p>この規約を変えるときは、このページでお知らせします。変更後に使い続けた場合は、新しい規約に同意したものとします。</p>
      </section>
      <section>
        <h2 className="zen">8. 準拠法</h2>
        <p>この規約は、日本の法律に従って解釈します。</p>
      </section>
      <ContactLines />
    </main>
  );
}
