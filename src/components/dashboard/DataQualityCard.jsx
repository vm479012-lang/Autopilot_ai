import React from 'react';

export default function DataQualityCard({ quality }) {
  if (!quality) return null;
  return (
    <div className="bg-tint-mint border border-border rounded-xl p-5 shadow-card flex flex-col md:flex-row gap-6 items-center">
      <div className="w-24 h-24 rounded-full border-4 border-success flex items-center justify-center shrink-0">
        <div className="text-center">
          <p className="text-2xl font-bold text-foreground leading-none">{quality.completeness}<span className="text-sm">%</span></p>
          <p className="text-[9px] uppercase font-bold text-muted-foreground mt-1 tracking-wider">Completeness</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 flex-1 w-full">
         <div className="bg-surface rounded-lg p-3 text-center border">
           <p className="text-[10px] uppercase font-bold text-muted-foreground">Missing Values</p>
           <p className="text-lg font-bold text-foreground mt-1">{quality.missing}</p>
         </div>
         <div className="bg-surface rounded-lg p-3 text-center border">
           <p className="text-[10px] uppercase font-bold text-muted-foreground">Duplicate Rows</p>
           <p className="text-lg font-bold text-foreground mt-1">{quality.duplicates}</p>
         </div>
         <div className="bg-surface rounded-lg p-3 text-center border">
           <p className="text-[10px] uppercase font-bold text-muted-foreground">Schema Fields</p>
           <p className="text-lg font-bold text-foreground mt-1">{quality.fields}</p>
         </div>
      </div>
    </div>
  );
}
