import React from 'react';

// Coordinated pastel tints cycled across KPI cards (light mode).
// In dark mode each tint falls back to var(--card), preserving the dark look.
const TINTS = [
  'bg-tint-purple',
  'bg-tint-blue',
  'bg-tint-cyan',
  'bg-tint-mint',
  'bg-tint-emerald',
  'bg-tint-orange',
];

export default function KPIGrid({ kpis }) {
  if (!kpis) return null;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, idx) => (
        <div
          key={idx}
          className={`${TINTS[idx % TINTS.length]} border border-border rounded-xl p-4 shadow-card`}
        >
          <p className="text-[10px] font-bold text-muted-foreground tracking-wider mb-1">{kpi.label}</p>
          <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
        </div>
      ))}
    </div>
  );
}
