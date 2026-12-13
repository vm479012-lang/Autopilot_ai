import React from 'react';

export default function ChartCard({ title, children }) {
  return (
    <div className="bg-tint-blue border rounded-xl p-5 shadow-card flex flex-col h-[320px]">
      <h3 className="text-sm font-bold text-foreground mb-4 shrink-0">{title}</h3>
      <div className="flex-1 w-full min-h-0 relative">
        {children}
      </div>
    </div>
  );
}
