import React, { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Download, Database, CheckCircle2, AlertTriangle, Sparkles, FileText } from 'lucide-react';
import KPIGrid from '../components/dashboard/KPIGrid';
import LineChartComponent from '../components/dashboard/LineChart';
import BarChartComponent from '../components/dashboard/BarChart';
import DonutChartComponent from '../components/dashboard/DonutChart';
import AreaChartComponent from '../components/dashboard/AreaChart';
import DataQualityCard from '../components/dashboard/DataQualityCard';
import DatasetPreview from '../components/dashboard/DatasetPreview';
import { dashboards as mockDashboardsMap } from '../data/mockDashboards';

export default function DashboardDetail({ id, onBack, onViewReport, generatedDashboards = [] }) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('Today');
  const [storedDashboard, setStoredDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch the persisted dashboard from the backend so View Analytics shows
  // the actual stored analysis results. Falls back to local state / demo data.
  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/dashboards/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('not found');
        return res.json();
      })
      .then(data => {
        if (!active || !data.success) return;
        const d = data.dashboard;
        setStoredDashboard({
          id: d.dashboard_id,
          title: d.title,
          description: d.description,
          dataset: d.dataset_filename,
          records: String(d.records),
          cols: String(d.columns),
          kpis: d.payload.kpis,
          quality: d.payload.quality,
          charts: d.payload.charts,
          schema: d.payload.schema,
          insights: d.payload.insights,
          previewColumns: d.payload.previewColumns,
          previewData: d.payload.previewData,
          is_stored: true,
        });
      })
      .catch(() => {
        // Not a persisted dashboard — fall back to local state or demo data.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  const generatedMatch = generatedDashboards.find(d => d.id === id);
  const dashboard = storedDashboard || generatedMatch || mockDashboardsMap[id];
  const isDemo = !storedDashboard && !generatedMatch;

  if (loading && !dashboard) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <div className="w-10 h-10 rounded-full border-2 border-border border-t-primary animate-spin"></div>
        <p className="text-sm text-muted-foreground">Loading dashboard from storage...</p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <h2 className="text-xl font-bold text-foreground">Dashboard not found</h2>
        <button onClick={onBack} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-md text-sm font-semibold hover:bg-primary-hover shadow-sm transition-colors">
          <ArrowLeft size={16} /> Back to Dashboards
        </button>
      </div>
    );
  }

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      const now = new Date();
      setLastUpdated(now.toLocaleTimeString());
    }, 1500);
  };

  const handleExport = () => {
    const exportData = {
      ...dashboard,
      exportTimestamp: new Date().toISOString()
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    const safeTitle = dashboard.title.replace(/[^a-z0-9]/gi, '_').replace(/_+/g, '_');
    downloadAnchorNode.setAttribute("download", `${safeTitle}.json`);
    document.body.appendChild(downloadAnchorNode); 
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const renderChart = (chart, idx) => {
    if (!chart) return null;
    switch (chart.type) {
      case 'line':
        return <LineChartComponent key={idx} title={chart.title} data={chart.data} dataKey={chart.dataKey} />;
      case 'bar':
        return <BarChartComponent key={idx} title={chart.title} data={chart.data} dataKey={chart.dataKey} />;
      case 'donut':
        return <DonutChartComponent key={idx} title={chart.title} data={chart.data} />;
      case 'area':
        return <AreaChartComponent key={idx} title={chart.title} data={chart.data} dataKey={chart.dataKey} />;
      default:
        return <BarChartComponent key={idx} title={chart.title} data={chart.data} dataKey={chart.dataKey} />;
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs font-bold text-foreground-secondary hover:text-foreground mb-2 transition-colors uppercase tracking-wider">
        <ArrowLeft size={14} /> Back to Dashboards
      </button>

      <div className="bg-tint-blue border rounded-xl p-5 shadow-card flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <h1 className="text-xl font-bold text-foreground">{dashboard.title}</h1>
            {isDemo ? (
              <span className="px-2 py-0.5 bg-muted/20 text-muted-foreground text-[10px] font-bold uppercase rounded-md border border-border">Demo Dashboard</span>
            ) : (
              <span className="px-2 py-0.5 bg-success/10 text-success text-[10px] font-bold uppercase rounded-md border border-success/20">Stored Dashboard</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-foreground font-mono bg-surface px-2 py-1 rounded border">
              <Database size={12} className="text-muted-foreground" /> {dashboard.dataset}
            </div>
            <span className="text-muted-foreground">Last updated {lastUpdated}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-3 py-1.5 bg-surface border rounded-md text-xs font-semibold hover:bg-border transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} /> {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          {onViewReport && (
            <button
              onClick={() => onViewReport(dashboard.id)}
              className="flex items-center gap-2 px-3 py-1.5 bg-surface border border-primary/30 rounded-md text-xs font-semibold text-primary hover:bg-primary-light transition-colors"
            >
              <FileText size={14} /> View Report
            </button>
          )}
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white rounded-md text-xs font-semibold hover:bg-primary-hover shadow-sm transition-colors"
          >
            <Download size={14} /> Export Dashboard
          </button>
        </div>
      </div>

      <KPIGrid kpis={dashboard.kpis} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {dashboard.charts && dashboard.charts.map((chart, idx) => renderChart(chart, idx))}
      </div>

      <div className="space-y-3">
        <h3 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider">Data Quality & Hygiene Audit</h3>
        <DataQualityCard quality={dashboard.quality} />
      </div>

      <div className="space-y-3">
        <h3 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider">INFERRED SCHEMA & COLUMN TYPES</h3>
        <div className="bg-card border rounded-xl shadow-card overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface text-foreground-secondary text-[11px] font-bold uppercase border-b">
              <tr>
                <th className="px-4 py-3">Column Name</th>
                <th className="px-4 py-3">Data Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Sample Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {dashboard.schema && dashboard.schema.map((s, i) => (
                <tr key={i}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{s.col}</td>
                  <td className="px-4 py-3 text-xs"><span className="bg-surface px-1.5 py-0.5 rounded border">{s.type}</span></td>
                  <td className={`px-4 py-3 text-xs font-semibold flex items-center gap-1 ${s.status === 'Valid' ? 'text-success' : 'text-warning'}`}>
                    {s.status === 'Valid' ? <CheckCircle2 size={12}/> : <AlertTriangle size={12}/>} {s.statusMsg}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{s.sample}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {dashboard.insights && dashboard.insights.length > 0 && (
        <div className="space-y-3 mt-8">
          <div className="flex items-center gap-2">
            <h3 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider">AI Automated Insights & Recommendations</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dashboard.insights.map((insight, i) => (
               <div key={i} className="bg-tint-purple border border-primary/20 rounded-xl p-4 flex gap-3">
                  <Sparkles className="text-primary shrink-0 mt-0.5" size={16} />
                  <p className="text-sm font-medium text-foreground leading-snug">{insight}</p>
               </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3 mt-8">
        <div className="flex items-center gap-2">
           <h3 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider">Dataset Preview Table</h3>
        </div>
        <DatasetPreview datasetName={dashboard.dataset} data={dashboard.previewData} columns={dashboard.previewColumns} />
      </div>
    </div>
  );
}
