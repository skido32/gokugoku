import type { Metadata } from 'next';

import { Drops } from '@/components/Drops';
import { Phone } from '@/components/Phone';
import { StoreButton } from '@/components/StoreButton';
import { pageMetadata } from '@/lib/metadata';

// タイトルと説明文は、レイアウトのもの(サイト全体の既定)を使う
export const metadata: Metadata = pageMetadata({ path: '/' });

const SHOTS_SHARE = [
  { src: '/images/pressed.webp', alt: 'あおに授乳を記録した直後のホーム画面', title: '押した瞬間に記録', text: '振動でお知らせ。押し間違えはその場で取り消せます' },
  { src: '/images/history.webp', alt: '日付ごとに並んだ授乳の履歴', title: '夫婦で共有', text: 'どちらが記録したかも表示されます' },
];

const SHOTS_COUNT = [
  { src: '/images/home-one.webp', alt: '子どもが1人のときのホーム画面', title: '1人', text: '大きなボタンが1つ' },
  { src: '/images/home-two.webp', alt: '子どもが2人のときのホーム画面', title: '2人', text: '左右に2つと「ふたりに授乳」' },
  { src: '/images/home-four.webp', alt: '子どもが4人のときのホーム画面', title: '3〜4人', text: '縦に並び、「みんなに授乳」も' },
];

const STEPS = [
  { title: 'アプリを入れる', text: '会員登録はありません。あなたの呼び名を入れるだけで始められます。' },
  { title: '家族をつくる', text: '家族の名前と、子どもの名前を入れます。ここから、すぐに記録できます。' },
  { title: 'パートナーに招待を送る', text: 'LINE などで送れます。受け取った人は、アプリを入れて8文字のコードを入れるだけです。' },
];

const NOT_INCLUDED = [
  { title: '会員登録', text: 'メールアドレスの登録も不要です。機種変更のときは、引き継ぎコードでデータを移せます。' },
  { title: '睡眠やおむつの記録', text: 'ボタンが増えると迷うので、授乳だけにしぼりました。' },
  { title: '量や間隔の判定', text: '「少ない」「間隔が短い」といった判定はしません。記録をつけるためのアプリです。' },
];

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">双子の授乳記録アプリ</p>
          <h1 className="zen">
            双子の授乳を、
            <br />
            ボタンひとつで記録
          </h1>
          <p className="lead">「最後に飲ませたのは何時？ どっちの子？」が、開けばすぐ分かります。パートナーのスマホでも、開けば同じ記録を見られます。</p>
          <div id="download" style={{ marginTop: 8 }}>
            <StoreButton />
          </div>
          <p className="muted" style={{ fontSize: 14 }}>
            無料で、広告もありません。会員登録もメールアドレスも不要で、ダウンロードしてすぐ使えます。
          </p>
        </div>
        <Phone src="/images/home-two.webp" alt="双子のホーム画面。あおとももの前回からの時間と、授乳のボタン" width={300} priority />
      </section>

      <section className="band white">
        <div className="stack">
          <h2 className="zen section-title">ボタンを押せば、記録完了</h2>
          <p className="narrow">確認画面は出ません。押せばそのまま記録され、パートナーが開いている画面にも数秒で反映されます。</p>
          <div className="shots">
            {SHOTS_SHARE.map((shot) => (
              <div key={shot.src} className="shot">
                <Phone src={shot.src} alt={shot.alt} width={240} />
                <div className="shot-caption">
                  <strong className="zen">{shot.title}</strong>
                  <span>{shot.text}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="stack">
          <h2 className="zen section-title">夫婦で使い始めるまで、3ステップ</h2>
          <ol className="steps" style={{ listStyle: 'none', padding: 0 }}>
            {STEPS.map((step, index) => (
              <li key={step.title} className="card">
                <span className="zen step-no" aria-hidden="true">
                  {index + 1}
                </span>
                <strong className="zen" style={{ fontSize: 18 }}>
                  {step.title}
                </strong>
                <span className="muted" style={{ fontSize: 14 }}>
                  {step.text}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band white">
        <div className="stack">
          <p className="eyebrow center">1〜4人に対応</p>
          <h2 className="zen section-title">ひとりっ子でも、三つ子でも使えます</h2>
          <p className="narrow">双子向けに作ったアプリですが、子どもの人数に応じてボタンの並びが変わります。年の近いきょうだいにも使えます。</p>
          <div className="shots">
            {SHOTS_COUNT.map((shot) => (
              <div key={shot.src} className="shot">
                <Phone src={shot.src} alt={shot.alt} width={240} />
                <div className="shot-caption">
                  <strong className="zen">{shot.title}</strong>
                  <span>{shot.text}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band night">
        <div className="split">
          <div className="split-text">
            <Drops width={140} night />
            <h2 className="zen">夜は自動で、まぶしくない配色に</h2>
            <p style={{ fontSize: 16, color: '#C9B4AA' }}>
              19時〜6時は、スマホの設定を変えなくても、落ち着いたココア色の画面に切り替わります。夜中に開いても、目がさえません。ボタンは片手で押しやすい画面の下にまとめました。
            </p>
          </div>
          <Phone src="/images/home-night.webp" alt="夜のココア色のホーム画面" width={260} night />
        </div>
      </section>

      <section className="band">
        <div className="split">
          <Phone src="/images/history-edit.webp" alt="記録を直す画面。子どもごとに種類と量を選べる" width={260} />
          <div className="split-text">
            <h2 className="zen">記録はあとから直せます</h2>
            <p className="muted" style={{ fontSize: 16 }}>
              履歴は日付ごとに並び、その日の子どもごとの回数も分かります。量・種類・時刻の修正や、記録し忘れた授乳の追加もできます。
            </p>
            <p className="muted" style={{ fontSize: 14 }}>
              種類はミルク・母乳・混合の3つ。量は入れなくても大丈夫です。
            </p>
            <p className="muted" style={{ fontSize: 14 }}>
              記録は、使っている間は消えません。家族の誰も1年使わなかったときは、子どもの情報を必要以上に持たないため、家族ごと自動で消えます。
            </p>
          </div>
        </div>
      </section>

      <section className="band white" style={{ padding: '64px 24px' }}>
        <div className="stack" style={{ gap: 24 }}>
          <h2 className="zen section-title">入れていない機能</h2>
          <div className="steps" style={{ marginTop: 0 }}>
            {NOT_INCLUDED.map((item) => (
              <div key={item.title} className="card-plain">
                <strong>{item.title}</strong>
                <br />
                <span className="muted">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band pink">
        <div className="cta">
          <h2 className="zen" style={{ fontSize: 30 }}>
            今夜の授乳から使えます
          </h2>
          <StoreButton />
          <p className="muted" style={{ fontSize: 13 }}>
            無料・広告なし。
          </p>
        </div>
      </section>
    </main>
  );
}
