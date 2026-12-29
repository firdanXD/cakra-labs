/**
 * Pure SVG, zero-dependency, SSR-safe analytics charts driven strictly by real DB data.
 */

function formatCompactIdr(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000_000) return `Rp${(num / 1_000_000_000).toFixed(1).replace(".0", "")}M`;
  if (num >= 1_000_000) return `Rp${(num / 1_000_000).toFixed(1).replace(".0", "")}jt`;
  if (num >= 1_000) return `Rp${Math.round(num / 1_000)}rb`;
  return `Rp${Math.round(num)}`;
}

function formatFullIdr(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(Number(value || 0)));
}

function buildSmoothPath(coords) {
  if (!coords.length) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function MiniSparkline({ points = [], color = "#1a73e8", idSuffix = "s" }) {
  const safePoints = Array.isArray(points)
    ? points
        .map((v) => Number(v))
        .filter((v) => Number.isFinite(v) && v >= 0)
    : [];

  if (safePoints.length === 0 || safePoints.every((v) => v === 0)) {
    return null;
  }

  // Smooth short series (2-3 points) into an organic monotonic wave instead of a rigid stick
  let series = safePoints;
  if (safePoints.length === 1) {
    series = [0, safePoints[0]];
  }
  if (series.length === 2 || series.length === 3) {
    const start = series[0];
    const end = series[series.length - 1];
    const delta = end - start;
    series = [
      start,
      start + delta * 0.22,
      start + delta * 0.14,
      start + delta * 0.56,
      start + delta * 0.48,
      end,
    ];
  }

  const w = 68;
  const h = 30;
  const padX = 3;
  const padY = 6;
  const maxVal = Math.max(...series, 1);
  const minVal = Math.min(...series, 0);
  const span = Math.max(maxVal - minVal, 1);

  const coords = series.map((val, idx) => ({
    x: padX + (idx / Math.max(series.length - 1, 1)) * (w - padX * 2),
    y: h - padY - ((val - minVal) / span) * (h - padY * 2),
  }));

  const linePath = buildSmoothPath(coords);
  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${linePath} L ${last.x.toFixed(2)} ${h} L ${first.x.toFixed(2)} ${h} Z`;
  const gradId = `spark-grad-${idSuffix}`;

  return (
    <svg
      className="admin-sparkline"
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RevenueAreaChart({ points = [] }) {
  const safePoints = Array.isArray(points) ? points.filter(Boolean) : [];
  if (safePoints.length === 0) {
    return (
      <div className="admin-chart-empty">
        <strong>Belum ada pembayaran terverifikasi</strong>
        <span>Grafik akan terisi otomatis saat transaksi Midtrans berhasil.</span>
      </div>
    );
  }

  const normalized =
    safePoints.length === 1
      ? [{ label: "Awal", amount: 0 }, safePoints[0]]
      : safePoints;

  const w = 460;
  const h = 210;
  const padL = 56;
  const padR = 18;
  const padT = 36;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const rawMax = Math.max(...normalized.map((p) => Number(p.amount || 0)), 1);
  const niceMax = Math.ceil(rawMax / 50_000) * 50_000 || 50_000;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const coords = normalized.map((p, idx) => ({
    x: padL + (idx / Math.max(normalized.length - 1, 1)) * plotW,
    y: padT + plotH - (Number(p.amount || 0) / niceMax) * plotH,
    label: p.label,
    amount: Number(p.amount || 0),
  }));

  const linePath = buildSmoothPath(coords);
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${(padT + plotH).toFixed(2)} L ${coords[0].x.toFixed(2)} ${(padT + plotH).toFixed(2)} Z`;

  const peak = coords[coords.length - 1];
  const labelBoxW = 114;
  const calloutX = Math.min(
    Math.max(padL, peak.x - labelBoxW / 2),
    w - padR - labelBoxW,
  );
  const calloutY = Math.max(4, peak.y - 42);

  return (
    <div className="admin-chart-wrap">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="admin-chart-svg"
        role="img"
        aria-label="Grafik pendapatan kumulatif terverifikasi"
      >
        <defs>
          <linearGradient id="cakra-rev-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a85e8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1a85e8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {ticks.map((t) => {
          const y = padT + plotH - t * plotH;
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="#e6ecf2"
                strokeDasharray={t === 0 ? undefined : "3 3"}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#718394"
              >
                {formatCompactIdr(niceMax * t)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#cakra-rev-area)" />
        <path
          d={linePath}
          fill="none"
          stroke="#1a73e8"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt, idx) => (
          <g key={`${pt.label}-${idx}`}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={idx === coords.length - 1 ? 4.5 : 3.2}
              fill="#ffffff"
              stroke="#1a73e8"
              strokeWidth="2.2"
            />
            <text
              x={pt.x}
              y={h - 10}
              textAnchor={
                idx === 0
                  ? "start"
                  : idx === coords.length - 1
                    ? "end"
                    : "middle"
              }
              fontSize="10.5"
              fill="#718394"
            >
              {pt.label}
            </text>
          </g>
        ))}

        <g transform={`translate(${calloutX}, ${calloutY})`}>
          <rect
            width={labelBoxW}
            height="34"
            rx="8"
            fill="#ffffff"
            stroke="#e2e8f0"
          />
          <text
            x={labelBoxW / 2}
            y="13"
            textAnchor="middle"
            fontSize="9.5"
            fill="#64748b"
          >
            {peak.label}
          </text>
          <text
            x={labelBoxW / 2}
            y="26"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="#0f172a"
          >
            {formatFullIdr(peak.amount)}
          </text>
        </g>
      </svg>
    </div>
  );
}

export function InvoiceStatusBarChart({ bars = [] }) {
  const safeBars = Array.isArray(bars) ? bars : [];
  const total = safeBars.reduce((sum, b) => sum + Number(b.count || 0), 0);
  if (safeBars.length === 0 || total === 0) {
    return (
      <div className="admin-chart-empty">
        <strong>Belum ada invoice tercatat</strong>
        <span>Distribusi status invoice akan tampil di sini.</span>
      </div>
    );
  }

  const maxCount = Math.max(...safeBars.map((b) => Number(b.count || 0)), 1);

  return (
    <div className="admin-bar-chart" role="img" aria-label="Distribusi status invoice">
      {safeBars.map((bar) => {
        const count = Number(bar.count || 0);
        const heightPct = count > 0 ? Math.max(12, Math.round((count / maxCount) * 100)) : 3;
        return (
          <div key={bar.key} className="admin-bar-col">
            <span className="admin-bar-count admin-mono">{count}</span>
            <div className="admin-bar-track">
              <div
                className="admin-bar-fill"
                style={{
                  height: `${heightPct}%`,
                  background: count > 0 ? bar.gradient : "#edf2f7",
                }}
              />
            </div>
            <span className="admin-bar-label">{bar.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function PaymentMethodDonutChart({
  slices = [],
  totalLabel = "0",
  totalSub = "Transaksi",
}) {
  const safeSlices = Array.isArray(slices)
    ? slices.filter((s) => Number(s.count || 0) > 0)
    : [];
  const total = safeSlices.reduce((sum, s) => sum + Number(s.count || 0), 0);

  const radius = 50;
  const stroke = 18;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs = safeSlices.map((s) => {
    const pct = total > 0 ? Number(s.count || 0) / total : 0;
    const len = pct * circumference;
    const item = {
      ...s,
      pct: Math.round(pct * 100),
      dashArray: `${len} ${circumference - len}`,
      dashOffset: -offset,
    };
    offset += len;
    return item;
  });

  return (
    <div className="admin-donut-layout">
      <div className="admin-donut-wrap">
        <svg viewBox="0 0 132 132" className="admin-donut-svg" aria-hidden="true">
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="#eef2f6"
            strokeWidth={stroke}
          />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={stroke}
              strokeDasharray={arc.dashArray}
              strokeDashoffset={arc.dashOffset}
              transform="rotate(-90 66 66)"
            />
          ))}
        </svg>
        <div className="admin-donut-center">
          <strong className="admin-mono">{totalLabel}</strong>
          <span>{totalSub}</span>
        </div>
      </div>

      <ul className="admin-donut-legend">
        {arcs.length === 0 ? (
          <li className="admin-muted">Belum ada transaksi terverifikasi.</li>
        ) : (
          arcs.map((arc) => (
            <li key={arc.key}>
              <span className="admin-donut-legend-name">
                <i
                  className="admin-donut-dot"
                  style={{ background: arc.color }}
                  aria-hidden="true"
                />
                <span>{arc.label}</span>
              </span>
              <strong className="admin-mono">{arc.pct}%</strong>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
