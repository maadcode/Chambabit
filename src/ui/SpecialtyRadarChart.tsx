import { SPECIALTIES, SPECIALTY_ORDER, type SpecialtyId } from '../config/specialties';

interface SpecialtyRadarChartProps {
  affinityScores: Record<SpecialtyId, number>;
  topTwoIds: [SpecialtyId, SpecialtyId];
  compact?: boolean;
}

export function SpecialtyRadarChart({
  affinityScores,
  topTwoIds,
  compact = false,
}: SpecialtyRadarChartProps) {
  const size = compact ? 220 : 300;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = compact ? 70 : 98;
  const count = SPECIALTY_ORDER.length;

  const maxRaw = Math.max(
    6,
    ...SPECIALTY_ORDER.map((id) => affinityScores[id] ?? 0),
  );

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxRadius * ratio,
      y: cy + Math.sin(angle) * maxRadius * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];

  const dataPoints = SPECIALTY_ORDER.map((id, idx) => {
    const raw = affinityScores[id] ?? 0;
    const ratio = Math.max(0.14, Math.min(1, raw / maxRaw));
    return {
      id,
      meta: SPECIALTIES[id],
      percent: Math.max(12, Math.min(100, Math.round((raw / maxRaw) * 100))),
      point: getPoint(idx, ratio),
      labelPoint: getPoint(idx, compact ? 1.24 : 1.23),
    };
  });

  const polygonPoints = dataPoints.map((d) => `${d.point.x},${d.point.y}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto block h-auto w-full max-w-[300px]"
      role="img"
      aria-label="Gráfico radar de afinidad en 7 especialidades tecnológicas"
    >
      {/* Concentric Heptagon Rings */}
      {rings.map((r) => {
        const pts = SPECIALTY_ORDER.map((_, idx) => {
          const p = getPoint(idx, r);
          return `${p.x},${p.y}`;
        }).join(' ');
        return (
          <polygon
            key={r}
            points={pts}
            fill="none"
            stroke="#334155"
            strokeWidth={1}
            strokeDasharray={r < 1 ? '3 3' : undefined}
          />
        );
      })}

      {/* Axes */}
      {SPECIALTY_ORDER.map((id, idx) => {
        const outer = getPoint(idx, 1);
        return (
          <line
            key={id}
            x1={cx}
            y1={cy}
            x2={outer.x}
            y2={outer.y}
            stroke="#334155"
            strokeWidth={1}
          />
        );
      })}

      {/* Affinity Area */}
      <polygon
        points={polygonPoints}
        fill="rgba(34, 211, 238, 0.25)"
        stroke="#22d3ee"
        strokeWidth={2.2}
      />

      {/* Vertices & Labels */}
      {dataPoints.map((item) => {
        const isTop = topTwoIds.includes(item.id);
        return (
          <g key={item.id}>
            <circle
              cx={item.point.x}
              cy={item.point.y}
              r={isTop ? 5 : 3.5}
              fill={item.meta.colorHex}
              stroke={isTop ? '#fef08a' : '#0f172a'}
              strokeWidth={isTop ? 2 : 1.2}
            />
            <text
              x={item.labelPoint.x}
              y={item.labelPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={isTop ? '#fef08a' : '#cbd5e1'}
              fontSize={compact ? 9.5 : 11}
              fontWeight={isTop ? 800 : 600}
              fontFamily="sans-serif"
            >
              {item.meta.shortName}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
