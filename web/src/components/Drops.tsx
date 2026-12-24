// ロゴ: 青とピンクの、顔のついたしずく(アプリのアイコンと同じ絵)
const FACE = 'M45 4C45 4 8 46 8 72a37 37 0 0 0 74 0C82 46 45 4 45 4z';

type Props = { width: number; night?: boolean };

export function Drops({ width, night = false }: Props) {
  const drops = night
    ? [{ x: 10, fill: '#9DBCE4', stroke: '#7FA6DA' }, { x: 48, fill: '#F4C2CF', stroke: '#F6B9C7' }]
    : [{ x: 10, fill: '#CFE0F5', stroke: '#79A6DC' }, { x: 48, fill: '#FBD3DD', stroke: '#E07D95' }];
  const ink = night ? '#2A211F' : '#4A3A35';
  return (
    <svg viewBox="11 25 78 55" width={width} height={Math.round((width * 55) / 78)} aria-hidden="true">
      {drops.map((drop) => (
        <g key={drop.x} transform={`translate(${drop.x} 26) scale(0.46)`}>
          <path d={FACE} fill={drop.fill} stroke={drop.stroke} strokeWidth={7} strokeLinejoin="round" />
          {night ? (
            <>
              <path d="M27 71q6-6 12 0M51 71q6-6 12 0" stroke={ink} strokeWidth={4} fill="none" strokeLinecap="round" />
              <path d="M41 83q4 3.5 8 0" stroke={ink} strokeWidth={4} fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx={33} cy={70} r={5} fill={ink} />
              <circle cx={57} cy={70} r={5} fill={ink} />
              <path d="M38 82q7 7 14 0" stroke={ink} strokeWidth={4} fill="none" strokeLinecap="round" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
