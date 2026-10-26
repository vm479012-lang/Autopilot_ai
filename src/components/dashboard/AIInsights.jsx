import React from 'react';
import { Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';

export default function AIInsights() {
  return (
    <div className="bg-gradient-to-br from-primary-light to-card border border-primary/20 rounded-2xl p-6 shadow-card relative overflow-hidden">
      <div className="absolute -top-10 -right-10 text-primary opacity-5">
        <Sparkles size={150} />
      </div>
      
      <div className="flex items-center gap-2 mb-4 relative z-10">
        <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-sm">
          <Sparkles size={16} />
        </div>
        <h3 className="text-lg font-bold text-foreground">AI Insights</h3>
      </div>
      
      <div className="mb-5 relative z-10">
        <span className="px-2.5 py-1 bg-primary/10 text-primary text-[10px] uppercase font-bold tracking-wider rounded-md border border-primary/20 inline-block mb-3">
          Future Feature
        </span>
        <p className="text-sm font-medium italic text-primary">
          AI Insights will appear here after Gemini integration.
        </p>
      </div>

      <div className="space-y-3 relative z-10">
        <div className="flex gap-3 items-start p-4 bg-card/60 backdrop-blur-md rounded-xl border border-border shadow-sm">
          <TrendingUp className="text-success mt-0.5 shrink-0" size={18} />
          <div>
            <p className="text-sm text-foreground font-medium">Revenue increased during the latest period.</p>
          </div>
        </div>
        
        <div className="flex gap-3 items-start p-4 bg-card/60 backdrop-blur-md rounded-xl border border-border shadow-sm">
          <TrendingUp className="text-primary mt-0.5 shrink-0" size={18} />
          <div>
            <p className="text-sm text-foreground font-medium">A small number of products contribute most of the sales.</p>
          </div>
        </div>

        <div className="flex gap-3 items-start p-4 bg-card/60 backdrop-blur-md rounded-xl border border-border shadow-sm">
          <AlertTriangle className="text-warning mt-0.5 shrink-0" size={18} />
          <div>
            <p className="text-sm text-foreground font-medium">Some columns contain missing values.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
