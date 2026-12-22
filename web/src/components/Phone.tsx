import Image from 'next/image';

// スマホの枠に、アプリの画面のイメージ(デザイン案から書き出した画像)を入れる
type Props = { src: string; alt: string; width: number; night?: boolean; priority?: boolean };

export function Phone({ src, alt, width, night = false, priority = false }: Props) {
  return (
    <div className={night ? 'phone night' : 'phone'} style={{ width }}>
      <Image src={src} alt={alt} width={780} height={1688} sizes={`${width}px`} priority={priority} />
    </div>
  );
}
