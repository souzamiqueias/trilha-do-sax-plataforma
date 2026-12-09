/**
 * Figuras rítmicas desenhadas visualmente (SVG) — o aluno vê a figura,
 * não só o nome. Semibreve, mínima, semínima, colcheia e pausas.
 */

export type FigureKind =
  | 'semibreve'
  | 'minima'
  | 'seminima'
  | 'colcheia'
  | 'pausa-semibreve'
  | 'pausa-minima'
  | 'pausa-seminima';

const FIGURE_INFO: Record<FigureKind, { name: string; beats: string }> = {
  semibreve: { name: 'Semibreve', beats: '4 tempos' },
  minima: { name: 'Mínima', beats: '2 tempos' },
  seminima: { name: 'Semínima', beats: '1 tempo' },
  colcheia: { name: 'Colcheia', beats: 'meio tempo' },
  'pausa-semibreve': { name: 'Pausa de semibreve', beats: '4 tempos de silêncio' },
  'pausa-minima': { name: 'Pausa de mínima', beats: '2 tempos de silêncio' },
  'pausa-seminima': { name: 'Pausa de semínima', beats: '1 tempo de silêncio' },
};

function NoteHead({ filled, cx, cy }: { filled: boolean; cx: number; cy: number }) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={11}
      ry={8}
      fill={filled ? '#1c1917' : '#fff'}
      stroke="#1c1917"
      strokeWidth={2}
      transform={`rotate(-15 ${cx} ${cy})`}
    />
  );
}

function Stem({ x, yTop }: { x: number; yTop: number }) {
  return <line x1={x} y1={52} x2={x} y2={yTop} stroke="#1c1917" strokeWidth={2.5} />;
}

export function Figure({ kind, size = 56 }: { kind: FigureKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label={FIGURE_INFO[kind].name}>
      {kind === 'semibreve' && (
        <ellipse cx={32} cy={32} rx={16} ry={11} fill="#fff" stroke="#1c1917" strokeWidth={2.5} />
      )}
      {kind === 'minima' && (
        <>
          <ellipse cx={26} cy={40} rx={11} ry={8} fill="#fff" stroke="#1c1917" strokeWidth={2} transform="rotate(-15 26 40)" />
          <Stem x={36} yTop={10} />
        </>
      )}
      {kind === 'seminima' && (
        <>
          <NoteHead filled cx={26} cy={40} />
          <Stem x={36} yTop={10} />
        </>
      )}
      {kind === 'colcheia' && (
        <>
          <NoteHead filled cx={26} cy={40} />
          <Stem x={36} yTop={10} />
          <path d="M36 10 Q 52 16 46 30" fill="none" stroke="#1c1917" strokeWidth={2.5} />
        </>
      )}
      {kind === 'pausa-semibreve' && (
        <rect x={20} y={18} width={24} height={10} fill="#1c1917" />
      )}
      {kind === 'pausa-minima' && (
        <rect x={20} y={32} width={24} height={10} fill="#1c1917" />
      )}
      {kind === 'pausa-seminima' && (
        <path d="M30 12 L 38 20 L 28 30 L 38 38 L 30 48 L 36 54" fill="none" stroke="#1c1917" strokeWidth={2.5} />
      )}
    </svg>
  );
}

/** Legenda com todas as figuras e seus valores — usada nas missões de ritmo. */
export function FigureLegend({ kinds }: { kinds: FigureKind[] }) {
  return (
    <div className="mb-3 flex flex-wrap gap-3">
      {kinds.map((k) => (
        <div key={k} className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2 py-1">
          <Figure kind={k} size={36} />
          <span className="text-xs font-bold text-stone-700">
            {FIGURE_INFO[k].name}
            <br />
            <span className="font-normal text-stone-500">{FIGURE_INFO[k].beats}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
