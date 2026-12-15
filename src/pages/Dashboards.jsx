import React, { useState, useEffect } from 'react';
import { Plus, LayoutDashboard, Database, ArrowRight, Search, UploadCloud, Trash2, AlertCircle, FileText } from 'lucide-react';
import { dashboardsList } from '../data/mockDashboards';

export default function Dashboards({ onSelect, onViewReport, onDelete, generatedDashboards = [], loading = false, error = '' }) {
  const [searchQuery, setSearchQuery] = useState('');

  // Real dashboards from the backend (newest first).
  const realDashboards = generatedDashboards.map(d => ({
    id: d.id,
    title: d.title,
    dataset: d.dataset,
    desc: d.description || 'AI Generated Dashboard',
    records: d.records || '0',
    cols: d.cols || '0',
    quality: d.quality ? `${d.quality.completeness}%` : 'N/A',
    date: d.created_at ? new Date(d.created_at).toLocaleString() : 'Just now',
    is_demo: false,
  }));

  // Demo dashboards are clearly distinguished from real generated ones.
  const demoDashboards = dashboardsList.map(d => ({ ...d, is_demo: true }));

  const allDashboards = [...realDashboards, ...demoDashboards];

  const filtered = allDashboards.filter(d =>
    d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.dataset.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = (dash) => {
    if (window.confirm(`Delete dashboard "${dash.title}"? This cannot be undone.`)) {
      onDelete(dash.id);
    }
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-bold text-foreground">Data Dashboards</h2>
            <span className="px-2 py-0.5 bg-primary-light text-primary text-[10px] font-bold uppercase rounded-md border border-primary/20">Dashboards</span>
          </div>
          <p className="text-sm text-foreground-secondary">Interactive analytics generated from tabular CSV datasets & automated pipelines.</p>
        </div>
      </div>

      <div className="bg-surface border rounded-xl p-4 flex gap-3 text-sm text-foreground-secondary items-start">
        <LayoutDashboard className="text-primary shrink-0 mt-0.5" size={16} />
        <div>
          <span className="font-bold text-foreground">Dashboard Agent Active:</span> Run a new task in the <b>New Task</b> tab to generate dynamic, data-driven dashboards from your own datasets. Generated dashboards are saved permanently.
        </div>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-xl font-bold flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search dashboards by name or dataset..."
          className="w-full pl-9 pr-4 py-2.5 bg-card border rounded-lg text-sm transition-all focus:border-primary outline-none focus:ring-1 focus:ring-primary shadow-sm"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1].map(i => (
            <div key={i} className="bg-skeleton border border-border rounded-xl p-5 shadow-card animate-pulse h-[220px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground bg-card border rounded-xl shadow-sm">
          No dashboards found.
        </div>
      ) : (
        <>
          {realDashboards.length > 0 && (
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-[13px] font-bold text-muted-foreground uppercase tracking-wider"><span className="w-2 h-2 rounded-full bg-purple-500"></span>Generated Dashboards</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {realDashboards.filter(d => d.title.toLowerCase().includes(searchQuery.toLowerCase()) || d.dataset.toLowerCase().includes(searchQuery.toLowerCase())).map((dash) => (
                  <div key={dash.id} className="bg-tint-blue border rounded-xl p-5 shadow-card flex flex-col h-full hover:border-primary/40 transition-colors">
                    <div className="flex gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg agent-cyan border flex items-center justify-center shrink-0">
                        <LayoutDashboard size={20} />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-[15px] font-bold text-foreground leading-tight">{dash.title}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 font-mono bg-surface w-fit px-1.5 py-0.5 rounded border">
                          <Database size={10} /> {dash.dataset}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(dash)}
                        className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors shrink-0"
                        aria-label="Delete dashboard"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <p className="text-sm text-foreground-secondary mb-5 flex-1 line-clamp-2">{dash.desc}</p>

                    <div className="grid grid-cols-3 gap-2 mb-5 py-3 border-y border-border/50">
                      <div className="text-center">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Records</p>
                        <p className="text-xs font-semibold text-foreground mt-0.5">{dash.records}</p>
                      </div>
                      <div className="text-center border-l border-border/50">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Columns</p>
                        <p className="text-xs font-semibold text-foreground mt-0.5">{dash.cols}</p>
                      </div>
                      <div className="text-center border-l border-border/50">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Quality</p>
                        <p className="text-xs font-semibold text-success mt-0.5">{dash.quality}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-muted-foreground">Created {dash.date}</span>
                      <div className="flex items-center gap-2">
                        {onViewReport && (
                          <button onClick={() => onViewReport(dash.id)} className="flex items-center gap-1 text-xs font-semibold text-accent-blue hover:text-primary transition-colors">
                            <FileText size={13} /> Report
                          </button>
                        )}
                        <button onClick={() => onSelect(dash.id)} className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-hover">
                          View Analytics <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {demoDashboards.filter(d => d.title.toLowerCase().includes(searchQuery.toLowerCase()) || d.dataset.toLowerCase().includes(searchQuery.toLowerCase())).length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="flex items-center gap-2 text-[13px] font-bold text-muted-foreground uppercase tracking-wider"><span className="w-2 h-2 rounded-full bg-cyan-500"></span>Demo Dashboards</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {demoDashboards.filter(d => d.title.toLowerCase().includes(searchQuery.toLowerCase()) || d.dataset.toLowerCase().includes(searchQuery.toLowerCase())).map((dash) => (
                  <div key={dash.id} className="bg-tint-purple border border-dashed rounded-xl p-5 shadow-card flex flex-col h-full hover:border-primary/40 transition-colors opacity-90">
                    <div className="flex gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                        <LayoutDashboard size={20} />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-bold text-foreground leading-tight">{dash.title}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 font-mono bg-surface w-fit px-1.5 py-0.5 rounded border">
                          <Database size={10} /> {dash.dataset}
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-foreground-secondary mb-5 flex-1">{dash.desc}</p>

                    <div className="grid grid-cols-3 gap-2 mb-5 py-3 border-y border-border/50">
                      <div className="text-center">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Records</p>
                        <p className="text-xs font-semibold text-foreground mt-0.5">{dash.records}</p>
                      </div>
                      <div className="text-center border-l border-border/50">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Columns</p>
                        <p className="text-xs font-semibold text-foreground mt-0.5">{dash.cols}</p>
                      </div>
                      <div className="text-center border-l border-border/50">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Quality</p>
                        <p className="text-xs font-semibold text-success mt-0.5">{dash.quality}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-muted-foreground">Created {dash.date}</span>
                      <button onClick={() => onSelect(dash.id)} className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-hover">
                        View Analytics <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
