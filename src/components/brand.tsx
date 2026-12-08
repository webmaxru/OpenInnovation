const WAVE_PERIOD = 58;
const wavePath = `M90 120${"q14.5 -13 29 0t29 0".repeat(8)}`;

// Chart-plate border: short ticks around the edge, like a nautical chart's
// graticule. Built once at module load.
const ticks = (() => {
  const marks: string[] = [];
  for (let x = 28; x < 560; x += 28) {
    marks.push(`M${x} 1V9M${x} 469V461`);
  }
  for (let y = 28; y < 470; y += 28) {
    marks.push(`M1 ${y}H9M559 ${y}H551`);
  }
  return marks.join("");
})();

// Depth contours of a glacial U-valley. Negative insets are the rock above the
// water; positive insets descend toward the deepest sounding.
const contours = [
  { inset: -84, opacity: 0.1, width: 1.2 },
  { inset: -52, opacity: 0.16, width: 1.2 },
  { inset: -24, opacity: 0.26, width: 1.2 },
  { inset: 0, opacity: 0.9, width: 3 },
  { inset: 32, opacity: 0.5, width: 1.6 },
  { inset: 70, opacity: 0.4, width: 1.6 },
  { inset: 112, opacity: 0.34, width: 1.6 },
  { inset: 160, opacity: 0.26, width: 1.6 },
];
const figures = [
  ["12", 138, 232],
  ["27", 372, 206],
  ["9", 414, 164],
  ["41", 168, 330],
  ["34", 396, 300],
] as const;

// Below 48px the inner contour turns to mush, so small sizes use the simplified
// mark (same geometry as the favicon): one wall, a thicker plumb line, a bigger dot.
export function BrandMark({ size = 36 }: { size?: number }) {
  const detail = size >= 48;
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="brand-mark-tile" width="96" height="96" rx="22" />
      <path
        d="M9 19H20V46a28 28 0 0 0 56 0V19H87"
        fill="none"
        stroke="#5cc3c0"
        strokeWidth={detail ? 5 : 7.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {detail && (
        <path
          d="M32 19V46a16 16 0 0 0 32 0V19"
          fill="none"
          stroke="#5cc3c0"
          strokeOpacity=".55"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        d="M48 10V44"
        stroke="#e9f4f3"
        strokeWidth={detail ? 2.4 : 3.5}
        strokeLinecap="round"
      />
      <circle
        cx="48"
        cy={detail ? 50 : 51}
        r={detail ? 6.5 : 8}
        fill="#e8664a"
      />
    </svg>
  );
}

// The product's one rule, drawn as a chart: live work is the moving surface;
// the official submission is a fixed sounding judges can rely on.
export function FjordChart() {
  const cx = 280;
  const wallBottom = 240;
  return (
    <figure className="fjord-chart">
      <svg
        viewBox="0 0 560 470"
        role="img"
        aria-label="Cross-section of a fjord. The moving water surface is labelled live work. A plumb line fixed at depth is labelled official submission, what judges review."
      >
        <defs>
          <clipPath id="chart-water">
            <rect x="90" y="86" width="380" height="64" />
          </clipPath>
        </defs>
        <rect
          x="1"
          y="1"
          width="558"
          height="468"
          rx="3"
          className="chart-frame"
        />
        <path d={ticks} className="chart-ticks" />
        {contours.map(({ inset, opacity, width }) => {
          const r = 190 - inset;
          return (
            <path
              key={inset}
              d={`M${cx - r} 0V${wallBottom}A${r} ${r} 0 0 0 ${cx + r} ${wallBottom}V0`}
              fill="none"
              stroke="#5cc3c0"
              strokeOpacity={opacity}
              strokeWidth={width}
            />
          );
        })}
        {figures.map(([figure, x, y]) => (
          <text key={figure} className="chart-figure" x={x} y={y}>
            {figure}
          </text>
        ))}
        <g clipPath="url(#chart-water)">
          <path
            className="chart-wave"
            d={wavePath}
            fill="none"
            stroke="#5cc3c0"
            strokeWidth="3.5"
            strokeLinecap="round"
            style={{ ["--wave-period" as string]: `${WAVE_PERIOD}px` }}
          />
        </g>
        <text className="chart-label" x="106" y="98">
          Live work
        </text>
        <path
          d={`M${cx} 120V304`}
          stroke="#e9f4f3"
          strokeWidth="2"
          fill="none"
        />
        <path
          d={Array.from(
            { length: 6 },
            (_, i) => `M${cx - 6} ${150 + i * 28}h12`,
          ).join("")}
          stroke="#e9f4f3"
          strokeOpacity=".65"
          strokeWidth="1.6"
          fill="none"
        />
        <circle
          cx={cx}
          cy="318"
          r="24"
          fill="none"
          stroke="#e8664a"
          strokeOpacity=".5"
          strokeWidth="1.6"
        />
        <circle cx={cx} cy="318" r="11" fill="#e8664a" />
        <text className="chart-label" x={cx} y="378" textAnchor="middle">
          Official submission
        </text>
        <text className="chart-note" x={cx} y="402" textAnchor="middle">
          what judges review
        </text>
      </svg>
    </figure>
  );
}
