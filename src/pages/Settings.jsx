import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function Settings({ theme, setTheme }) {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">System Settings & Theme</h1>
      </div>

      <div className="bg-tint-blue border rounded-xl p-6 shadow-card space-y-8">
        
        {/* Interface Theme */}
        <section>
          <h3 className="text-sm font-bold text-foreground mb-3">Interface Theme</h3>
          <div className="flex gap-3">
            <button 
              onClick={() => setTheme('light')}
              className={`px-4 py-2 border rounded-md text-xs font-semibold transition-colors ${theme === 'light' ? 'bg-primary-light text-primary border-primary/30' : 'bg-surface hover:bg-border text-foreground'}`}
            >
              Light Mode
            </button>
            <button 
              onClick={() => setTheme('dark')}
              className={`px-4 py-2 border rounded-md text-xs font-semibold transition-colors ${theme === 'dark' ? 'bg-primary-light text-primary border-primary/30' : 'bg-surface hover:bg-border text-foreground'}`}
            >
              Dark Mode
            </button>
          </div>
        </section>

        <hr className="border-border" />

        {/* FastAPI Backend */}
        <section>
          <h3 className="text-sm font-bold text-foreground mb-1">FastAPI Backend Connection</h3>
          <p className="text-xs text-muted-foreground mb-4">Configure the endpoint for the Python orchestration backend.</p>
          <div className="flex gap-3 max-w-md">
            <input 
              type="text" 
              defaultValue="http://localhost:8000" 
              className="flex-1 px-3 py-2 bg-surface border rounded-md text-sm font-mono focus:border-primary outline-none"
            />
            <button className="px-4 py-2 bg-surface border rounded-md text-xs font-semibold hover:bg-border transition-colors shrink-0">
              Test Ping
            </button>
          </div>
        </section>

        <hr className="border-border" />

        {/* Gemini Integration */}
        <section>
          <h3 className="text-sm font-bold text-foreground mb-1">Gemini Autonomous Agent Integration</h3>
          <p className="text-xs text-muted-foreground mb-4">Phase 2 AI integration settings.</p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface border rounded-md">
             <CheckCircle2 size={14} className="text-muted-foreground" />
             <span className="text-xs font-semibold text-muted-foreground">Prepared for Phase 2 Integration</span>
          </div>
        </section>

      </div>
    </div>
  );
}
