import { CONTACT_EMAIL, OPERATOR } from '@/lib/site';

// ポリシーと規約の末尾の、運営者と連絡先
export function ContactLines() {
  return (
    <section>
      <h2 className="zen">お問い合わせ</h2>
      <p>運営者: {OPERATOR}</p>
      <p>
        連絡先: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </section>
  );
}
