import React from 'react';
import { Moon, Sun } from 'lucide-react';

export default function Header({ title, theme, toggleTheme }) {
  return (
    <header className="h-[60px] border-b bg-card flex items-center justify-between px-6 shrink-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
      <div className="flex items-center gap-3">
        <h1 className="text-[15px] font-semibold text-foreground tracking-tight">{title}</h1>
        <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded-full border border-primary/20">
          AutoPilot AI v0.2
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-surface px-2.5 py-1.5 rounded-md border">
          <div className="w-1.5 h-1.5 rounded-full bg-success"></div>
          Backend: Ready (:8000)
        </div>
        <button 
          onClick={toggleTheme}
          className="p-1.5 text-foreground-secondary hover:text-foreground hover:bg-surface rounded-md transition-colors"
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-[11px] font-bold shadow-sm">
          AP
        </div>
      </div>
    </header>
  );
}
