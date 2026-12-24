import type { Metadata } from 'next';

import { ContactLines } from '@/components/ContactLines';
import { pageMetadata } from '@/lib/metadata';
import { ESTABLISHED_ON } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  path: '/privacy/',
  title: 'プライバシーポリシー',
  description: 'ゴクゴクが扱う情報と、その使い方や保存する期間。会員登録はなく、メールアドレスも集めません。',
});

const COLLECTED = [
  ['あなたの呼び名', '記録した人として、家族に表示します(例: ママ、パパ)'],
  ['家族の名前', '設定と、招待された人の参加の確認画面に表示します(例: 山田家)'],
  ['子どもの名前', 'ニックネームでもかまいません'],
  ['授乳の記録', '時刻、種類(ミルク・母乳・混合)、量、記録した人'],
  ['最後に使った日', 'スマホをなくした人の古いアカウントを見分けられるよう、家族に表示します(例: 12日前に使いました)'],
  ['通信の記録', 'アクセスした日時と、通信元の IP アドレス'],
];

const RETENTION = [
  ['授乳の記録', '家族の誰かが使っている間は残します。家族の誰も1年使わなかったときは、家族と子どもの情報ごと、自動で削除します'],
  ['取り消した記録', '24時間後に削除します'],
  ['アカウント', '設定画面の「アカウントを削除」で、すぐに削除します。家族があなた1人なら、家族・子ども・記録もすべて削除します'],
  ['家族に入らなかったアカウント', '30日使われなければ削除します'],
  ['通信の記録', 'およそ7日で自動で削除されます'],
];

function Table({ rows }: { rows: string[][] }) {
  return (
    <div className="table-box">
      <table>
        <tbody>
          {rows.map(([head, body]) => (
            <tr key={head}>
              <th scope="row">{head}</th>
              <td>{body}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Privacy() {
  return (
    <main className="doc">
      <div className="doc-head">
        <h1 className="zen">プライバシーポリシー</h1>
        <p className="muted">ゴクゴク(以下「このアプリ」)が預かる情報と、その扱いについて説明します。このアプリは、授乳の記録を夫婦で共有するために必要な情報だけを預かります。</p>
        <p className="muted" style={{ fontSize: 13 }}>
          制定日: {ESTABLISHED_ON}
        </p>
      </div>
      <section>
        <h2 className="zen">預かる情報</h2>
        <Table rows={COLLECTED} />
        <p>メールアドレス、電話番号、本名、位置情報、連絡先、写真は預かりません。会員登録もありません。</p>
      </section>
      <section>
        <h2 className="zen">使い道</h2>
        <ul>
          <li>授乳の記録を保存し、家族のメンバーの間で共有するため</li>
          <li>不正な利用(招待コードの総当たりなど)を防ぐため</li>
          <li>不具合を調べて直すため</li>
        </ul>
        <p>広告や、利用状況の分析には使いません。</p>
      </section>
      <section>
        <h2 className="zen">第三者への提供</h2>
        <p>法令にもとづく場合を除き、預かった情報を第三者に提供・販売することはありません。</p>
        <p>データの保存には、次のサービスを使っています。どちらも、預かった情報をこのアプリの動作のためだけに扱います。</p>
        <ul>
          <li>Fly.io: アプリのサーバー(シンガポール)</li>
          <li>Neon: データベース(シンガポール。Amazon Web Services 上)</li>
        </ul>
      </section>
      <section>
        <h2 className="zen">消えるまでの期間</h2>
        <Table rows={RETENTION} />
        <p>障害に備えて、データベースは最大7日分の履歴を残しています。削除した情報も、この履歴からは最大7日で消えます。</p>
      </section>
      <section>
        <h2 className="zen">家族のメンバーに見える情報</h2>
        <p>
          同じ家族のメンバーには、あなたの呼び名、あなたが付けた記録、あなたが最後にアプリを使ったおおよその日(「12日前」など。スマホをなくした人の古いアカウントを見分けるため)が見えます。家族を抜けたりアカウントを削除したりしても、あなたが付けた記録は家族に残り、記録した人は「退会したユーザー」と表示されます。
        </p>
      </section>
      <section>
        <h2 className="zen">安全のための取り組み</h2>
        <ul>
          <li>通信はすべて暗号化しています(HTTPS)</li>
          <li>端末を識別する鍵や招待コードは、そのままの形では保存しません</li>
          <li>子どもの名前は、サーバーの動作記録(ログ)に書き出しません</li>
        </ul>
      </section>
      <section>
        <h2 className="zen">このポリシーの変更</h2>
        <p>内容を変えるときは、このページでお知らせします。大きな変更は、アプリの中でもお知らせします。</p>
      </section>
      <ContactLines />
    </main>
  );
}
