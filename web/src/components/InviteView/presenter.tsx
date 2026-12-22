import { StoreButton } from '@/components/StoreButton';

import type { InviteState } from './hooks';

type Props = {
  state: InviteState;
  copy: 'idle' | 'copied' | 'failed';
  openAppUrl: string | null;
  onCopy: () => void;
};

const COPY_LABEL = { idle: 'コードをコピー', copied: 'コピーしました', failed: 'コピーできませんでした' } as const;

export function InvitePresenter({ state, copy, openAppUrl, onCopy }: Props) {
  if (state.kind === 'invalid') {
    return (
      <main className="invite">
        <h1 className="zen" style={{ fontSize: 26 }}>
          リンクが正しくありません
        </h1>
        <p className="muted" style={{ fontSize: 15 }}>
          招待のリンクが、途中で切れているかもしれません。招待のメッセージにある8文字のコードを、アプリの「招待コードで参加」から入れてください。
        </p>
        <StoreButton compact />
      </main>
    );
  }

  return (
    <main className="invite">
      <p className="eyebrow" style={{ fontSize: 14 }}>
        家族への招待
      </p>
      <h1 className="zen">
        ゴクゴクで、授乳の記録を
        <br />
        一緒につけませんか
      </h1>
      <p className="muted" style={{ fontSize: 15 }}>
        パートナーから、家族への招待が届いています。アプリを入れて、下の招待コードを入れると、同じ記録を見られます。
      </p>
      <div className="code-box">
        <span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>
          招待コード
        </span>
        <span className="zen code">{state.kind === 'ready' ? state.code : '・・・・・・・・'}</span>
        <button type="button" className="copy" onClick={onCopy} disabled={state.kind !== 'ready'} aria-live="polite">
          {COPY_LABEL[copy]}
        </button>
      </div>
      <ol>
        <li>下のボタンから、アプリを入れます(無料)</li>
        <li>呼び名を入れたあと、「招待コードで参加」を選びます</li>
        <li>招待コードを入れると、家族に入れます</li>
      </ol>
      <StoreButton compact />
      {openAppUrl ? (
        <div className="open-app">
          <span className="muted" style={{ fontSize: 13 }}>
            アプリを入れている方
          </span>
          <a href={openAppUrl}>アプリで開く</a>
        </div>
      ) : null}
      <p className="muted" style={{ fontSize: 12 }}>
        招待コードには有効期限があります。期限が切れていたら、招待した人に送り直してもらってください。
      </p>
    </main>
  );
}
