import React, { useState } from 'react';
import { Database, X } from 'lucide-react';

const mockTasks = [
  { id: 'TSK-1042', title: 'Q3 Churn Analysis', status: 'Completed', dataset: 'users_q3.csv', rows: '9,551', duration: '45s', date: 'Oct 24, 2026', agents: ['Planner', 'Data', 'Dashboard'], type: 'dashboard' },
  { id: 'TSK-1041', title: 'Financial Report Generation', status: 'Completed', dataset: 'finance.csv', rows: '1,200', duration: '32s', date: 'Oct 23, 2026', agents: ['Planner', 'Data', 'Report'], type: 'report' },
  { id: 'TSK-1040', title: 'Sales Dashboard', status: 'Failed', dataset: 'sales_raw.csv', rows: '-', duration: '5s', date: 'Oct 23, 2026', agents: ['Planner', 'Data'], type: 'none', error: 'CSV Schema Validation Failed: Missing required column "revenue".' },
];

export default function TaskHistory({ onViewDashboard, onViewReport }) {
  const [logModal, setLogModal] = useState(null);

  const handleViewOutput = (task) => {
    if (task.type === 'dashboard') {
      onViewDashboard(task.id);
    } else if (task.type === 'report') {
      onViewReport(task.id);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Task Execution History</h1>
      </div>

      <div className="bg-card border rounded-xl shadow-card overflow-hidden">
        <div className="divide-y divide-border">
          {mockTasks.map((task, i) => (
            <div key={i} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface/30 transition-colors">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-sm font-bold text-foreground">{task.title}</h3>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                    task.status === 'Completed' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
                  }`}>
                    {task.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground mt-2">
                  <span className="font-mono bg-surface px-1.5 py-0.5 rounded border flex items-center gap-1"><Database size={10}/> {task.dataset}</span>
                  <span>{task.rows} rows</span>
                  <span>{task.duration}</span>
                  <span>{task.date}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-4 shrink-0">
                <div className="flex gap-1">
                  {task.agents.map(a => (
                    <span key={a} className="px-1.5 py-0.5 bg-surface border rounded text-[9px] font-semibold text-foreground-secondary">{a}</span>
                  ))}
                </div>
                
                {task.status === 'Completed' ? (
                  <button 
                    onClick={() => handleViewOutput(task)}
                    className="px-3 py-1.5 bg-primary-light text-primary text-xs font-semibold rounded hover:bg-primary hover:text-white transition-colors"
                  >
                    View Output
                  </button>
                ) : (
                  <button 
                    onClick={() => setLogModal(task)}
                    className="px-3 py-1.5 bg-surface text-foreground-secondary text-xs font-semibold rounded hover:bg-border transition-colors"
                  >
                    View Logs
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {logModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/20 backdrop-blur-sm p-4">
          <div className="bg-card border rounded-2xl p-6 shadow-xl max-w-lg w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-foreground">Execution Logs: {logModal.title}</h3>
              <button onClick={() => setLogModal(null)} className="p-1 text-muted-foreground hover:bg-surface rounded-md"><X size={18} /></button>
            </div>
            <div className="bg-surface/50 border rounded-lg p-4 font-mono text-xs text-foreground-secondary space-y-2 h-40 overflow-y-auto">
              <p>[00:00:01] Task initialized.</p>
              <p>[00:00:02] AI Planner delegated data profiling.</p>
              <p className="text-destructive font-bold">[00:00:05] FATAL ERROR: {logModal.error}</p>
              <p>[00:00:05] Execution aborted.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
