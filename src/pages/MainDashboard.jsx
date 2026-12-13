import React from 'react';
import { Database, LayoutDashboard, Bot, FileText, Plus, Play, Server, Activity, Mail } from 'lucide-react';

const kpis = [
  { label: 'DATASETS PROFILED', value: '14' },
  { label: 'ACTIVE DASHBOARDS', value: '4' },
  { label: 'AUTONOMOUS AGENTS', value: '5' },
  { label: 'GENERATED REPORTS', value: '12' },
];

const agents = [
  { name: 'AI Planner', icon: Bot, desc: 'Decomposes natural language tasks into workflows', color: 'agent-purple border' },
  { name: 'Data Agent', icon: Database, desc: 'Profiles schemas, cleans data, computes KPIs', color: 'agent-cyan border' },
  { name: 'Dashboard Agent', icon: LayoutDashboard, desc: 'Generates visualizations & visual encodings', color: 'agent-blue border' },
  { name: 'Report Agent', icon: FileText, desc: 'Drafts structured analytical reports', color: 'agent-mint border' },
  { name: 'Email Agent', icon: Mail, desc: 'Packages insights for stakeholder delivery', color: 'agent-orange border' },
];

export default function MainDashboard({ onNavigate }) {
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="gradient-welcome border border-border rounded-xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Welcome to AutoPilot AI</h2>
          <p className="text-sm mt-1 text-foreground-secondary">
            Autonomous multi-agent platform for data analysis, interactive dashboard generation, and executive reporting.
          </p>
        </div>
        <button 
          onClick={() => onNavigate('new_task')}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-md text-sm font-semibold shadow-sm hover:bg-primary-hover transition-colors shrink-0"
        >
          <Plus size={16} /> Launch New Task
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const tints = ['bg-tint-purple', 'bg-tint-cyan', 'bg-tint-mint', 'bg-tint-orange'];
          return (
            <div key={idx} className={`${tints[idx % tints.length]} border border-border rounded-xl p-5 shadow-card flex flex-col items-center text-center`}>
              <p className="text-[10px] font-bold text-muted-foreground tracking-wider mb-2">{kpi.label}</p>
              <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Active Data Dashboards */}
        <div className="space-y-3">
          <h3 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider">Active Data Dashboards</h3>
          <div className="bg-card border rounded-xl shadow-card overflow-hidden">
            {[
              { title: 'Operations Dashboard', dataset: 'operations.csv', icon: LayoutDashboard, dot: 'bg-purple-500' },
              { title: 'Customer Churn Analysis', dataset: 'users_q3.csv', icon: LayoutDashboard, dot: 'bg-cyan-500' },
              { title: 'Financial Overview', dataset: 'finance_summary.csv', icon: LayoutDashboard, dot: 'bg-emerald-500' }
            ].map((dash, i) => (
              <div key={i} className={`p-4 flex items-center justify-between ${i !== 2 ? 'border-b' : ''} hover:bg-surface/50 transition-colors cursor-pointer`} onClick={() => onNavigate('dashboards')}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-primary-light text-primary flex items-center justify-center shrink-0">
                    <dash.icon size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${dash.dot} shrink-0`}></span>
                      <h4 className="text-sm font-semibold text-foreground">{dash.title}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{dash.dataset}</p>
                  </div>
                </div>
                <Play size={14} className="text-muted-foreground" />
              </div>
            ))}
            <div className="p-3 border-t bg-surface/30 text-center">
              <button onClick={() => onNavigate('dashboards')} className="text-xs font-semibold text-primary hover:underline">View All Dashboards →</button>
            </div>
          </div>
        </div>

        {/* Right: Agent Orchestration Stack */}
        <div className="space-y-3">
          <h3 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider">Agent Orchestration Stack</h3>
          <div className="bg-card border rounded-xl shadow-card p-4 space-y-3">
            {agents.map((agent, i) => (
              <div key={i} className="flex items-center gap-3 p-3 border rounded-lg bg-background">
                <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${agent.color}`}>
                  <agent.icon size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-foreground">{i + 1}. {agent.name}</h4>
                    {i === 0 && <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse"></span>}
                  </div>
                  <p className="text-[11px] text-foreground-secondary mt-0.5">{agent.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
