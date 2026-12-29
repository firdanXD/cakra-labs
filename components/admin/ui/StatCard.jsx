import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MiniSparkline } from "@/components/admin/ui/DashboardCharts";

const SPARK_COLORS = {
  blue: "#1a73e8",
  violet: "#7c3aed",
  teal: "#0d9488",
  rose: "#e11d48",
};

export default function StatCard({
  label,
  value,
  sub,
  trendLabel,
  trendTone = "neutral",
  icon: Icon,
  tileTone = "blue",
  sparklinePoints,
  mono = false,
  href,
}) {
  const safeTone = SPARK_COLORS[tileTone] ? tileTone : "blue";
  const tileClass = `admin-stat-tile admin-stat-tile--${safeTone}`;
  const trendClass = `admin-kpi-trend admin-kpi-trend--${trendTone}`;

  const inner = (
    <>
      <div className="admin-stat-row">
        {Icon && (
          <span className={tileClass} aria-hidden="true">
            <Icon size={21} strokeWidth={2} />
          </span>
        )}
        <div className="admin-stat-body">
          <span className="admin-kpi-label">{label}</span>
          <strong className={mono ? "admin-kpi-value admin-mono" : "admin-kpi-value"}>
            {value}
          </strong>
        </div>
        {Array.isArray(sparklinePoints) && (
          <MiniSparkline
            points={sparklinePoints}
            color={SPARK_COLORS[safeTone]}
            idSuffix={safeTone}
          />
        )}
      </div>
      {(trendLabel || sub || href) && (
        <div className="admin-kpi-sub">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            {trendLabel && <span className={trendClass}>{trendLabel}</span>}
            {sub && <span>{sub}</span>}
          </span>
          {href && <ArrowUpRight size={14} style={{ flexShrink: 0, color: "#64748b" }} aria-hidden="true" />}
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="admin-stat-card admin-stat-card--link">
        {inner}
      </Link>
    );
  }

  return <article className="admin-stat-card">{inner}</article>;
}
