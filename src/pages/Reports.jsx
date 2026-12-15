import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Copy,
  Calendar,
  CheckCircle2,
  Database,
  Activity,
  TrendingUp,
  Lightbulb,
  Columns3,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import LineChartComponent from '../components/dashboard/LineChart';
import BarChartComponent from '../components/dashboard/BarChart';
import DonutChartComponent from '../components/dashboard/DonutChart';
import AreaChartComponent from '../components/dashboard/AreaChart';

// Clearly-labelled demo reports. These are NOT generated reports — real
// reports are fetched from the backend and shown in the "Generated Reports"
// section above them.
const mockReports = [
  { id: 'demo-1', title: 'Q3 Customer Retention Summary', date: 'Oct 24, 2026', dataset: 'customer_data_q3.csv', is_demo: true, content: `Overall customer retention for Q3 remained stable at 94.2%. However, the automated analysis identified a concerning trend among early-stage enterprise accounts.\n\nKey Findings:\n- Accounts with MRR > $5,000 exhibit a 15% higher churn risk if their weekly login average drops below 2.\n- The "Advanced Analytics" module strongly correlates with retention, improving customer lifespan by an average of 8 months.\n- Missing data in the last_login_date column for 3 recent onboardings requires immediate data hygiene review.` },
  { id: 'demo-2', title: 'Marketing Spend Efficiency', date: 'Oct 15, 2026', dataset: 'marketing_q3.csv', is_demo: true, content: `Marketing ROI for Q3 showed a 12% improvement over Q2.\n\nKey Findings:\n- Social media ad spend yielded the highest conversion rate at 4.2%.\n- Cost per acquisition (CPA) decreased by $15.` },
];

function _fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function _renderChart(summary) {
  if (!summary || !summary.data) return null;
  const common = { title: summary.title, data: summary.data, dataKey: summary.dataKey || 'value' };
  switch (summary.type) {
    case 'line': return <LineChartComponent {...common} />;
    case 'area': return <AreaChartComponent {...common} />;
    case 'donut': return <DonutChartComponent title={summary.title} data={summary.data} />;
    case 'bar':
    default: return <BarChartComponent {...common} />;
  }
}

function _downloadMarkdown(report) {
  let md;
  if (report.is_demo) {
    md = `# ${report.title}\n\n${report.content}`;
  } else {
    const c = report.content || {};
    const lines = [
      `# ${c.title || report.title}`,
      '',
      `**Dataset:** ${c.dataset_filename || report.dataset_filename}`,
      `**Records:** ${c.records ?? report.records}  **Columns:** ${c.columns ?? report.columns}`,
      `**Generated:** ${_fmtDate(report.created_at)}`,
      '',
      `## Summary`,
      '',
      c.summary || report.summary,
      '',
      `## Data Quality`,
      '',
      `- Completeness: ${c.data_quality?.completeness ?? '—'}%`,
      `- Missing values: ${c.data_quality?.missing_values ?? '—'}`,
      `- Duplicate rows: ${c.data_quality?.duplicates ?? '—'}`,
      `- Fields: ${c.data_quality?.fields ?? '—'}`,
      '',
    ];
    if (c.key_statistics?.length) {
      lines.push(`## Key Statistics`, '', '| Column | Count | Mean | Std | Min | Max |', '| --- | --- | --- | --- | --- | --- |');
      c.key_statistics.forEach(s => {
        lines.push(`| ${s.column} | ${s.count} | ${s.mean} | ${s.std} | ${s.min} | ${s.max} |`);
      });
      lines.push('');
    }
    if (c.findings?.length) {
      lines.push(`## Findings`, '');
      c.findings.forEach(f => lines.push(`- ${f}`));
      lines.push('');
    }
    if (c.trends?.length) {
      lines.push(`## Trends & Patterns`, '');
      c.trends.forEach(t => lines.push(`- ${t}`));
      lines.push('');
    }
    if (c.column_observations?.length) {
      lines.push(`## Column Observations`, '', '| Column | Type | Nulls | Note |', '| --- | --- | --- | --- |');
      c.column_observations.forEach(o => lines.push(`| ${o.column} | ${o.type} | ${o.nulls} | ${o.note} |`));
      lines.push('');
    }
    if (c.recommendations?.length) {
      lines.push(`## Recommendations`, '');
      c.recommendations.forEach(r => lines.push(`- ${r}`));
    }
    md = lines.join('\n');
  }
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(report.title || 'report').replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'report'}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Reports({ initialReportId, reports = [], loading = false, error = '' }) {
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Resolve an incoming selection: match a real report by report_id OR
  // dashboard_id, otherwise fall back to a demo report id.
  useEffect(() => {
    if (!initialReportId) return;
    const realMatch = reports.find(
      r => r.id === initialReportId || r.dashboard_id === initialReportId
    );
    if (realMatch) {
      setSelectedId(realMatch.id);
    } else if (mockReports.some(r => r.id === initialReportId)) {
      setSelectedId(initialReportId);
    }
  }, [initialReportId, reports]);

  // Fetch the full report content whenever a real report is selected.
  useEffect(() => {
    let active = true;
    if (!selectedId) { setDetail(null); return; }
    const real = reports.find(r => r.id === selectedId);
    if (!real || real.is_demo) {
      const demo = mockReports.find(r => r.id === selectedId);
      setDetail(demo ? { ...demo, content: demo.content } : null);
      setDetailLoading(false);
      return;
    }
    setDetailLoading(true);
    setDetail(null);
    fetch(`/api/reports/${selectedId}`)
      .then(res => { if (!res.ok) throw new Error('not found'); return res.json(); })
      .then(data => { if (active && data.success) setDetail(data.report); })
      .catch(() => { /* keep selection, show error state */ })
      .finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; };
  }, [selectedId, reports]);

  const handleView = (report) => {
    setSelectedId(report.id);
  };

  const handleCopy = () => {
    if (!detail) return;
    const text = detail.is_demo ? detail.content : (detail.content?.summary || detail.summary || '');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  const handleDownload = (report) => _downloadMarkdown(report);

  const report = detail;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Executive Reports</h1>
        <p className="text-sm text-foreground-secondary mt-1">
          Detailed analytical reports generated automatically from every dashboard, built from the real dataset analysis.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-xl font-bold flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: report list */}
        <div className="lg:w-1/3 space-y-6">
          {/* Generated reports (real) */}
          <div className="bg-tint-purple border rounded-xl shadow-card overflow-hidden">
            <div className="p-3 bg-surface/50 border-b flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Generated Reports</h3>
            </div>
            <div className="divide-y divide-border">
              {loading ? (
                <div className="p-6 animate-pulse space-y-3">
                  <div className="h-4 bg-skeleton rounded w-3/4"></div>
                  <div className="h-3 bg-skeleton rounded w-1/2"></div>
                  <div className="h-3 bg-skeleton rounded w-2/3"></div>
                </div>
              ) : reports.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  No generated reports yet. Run a New Task to generate a dashboard — a report is created automatically.
                </div>
              ) : (
                reports.map(r => (
                  <div
                    key={r.id}
                    onClick={() => handleView(r)}
                    className={`p-4 cursor-pointer transition-colors ${selectedId === r.id ? 'bg-tint-blue border-l-2 border-primary' : 'hover:bg-tint-blue/40'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`text-sm font-bold leading-tight ${selectedId === r.id ? 'text-primary' : 'text-foreground'}`}>{r.title}</h4>
                      <FileText size={14} className={`mt-0.5 shrink-0 ${selectedId === r.id ? 'text-primary' : 'text-muted-foreground'}`} />
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1 truncate">
                      <Database size={10} /> {r.dataset_filename}
                    </p>
                    <p className="text-[11px] text-foreground-secondary mt-2 line-clamp-2">{r.summary}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] font-medium text-muted-foreground">{_fmtDate(r.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Demo reports (clearly labelled) */}
          <div className="bg-tint-blue border border-dashed rounded-xl shadow-card overflow-hidden">
            <div className="p-3 bg-surface/50 border-b flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Demo Reports</h3>
            </div>
            <div className="divide-y divide-border">
              {mockReports.map(r => (
                <div
                  key={r.id}
                  onClick={() => handleView(r)}
                  className={`p-4 cursor-pointer transition-colors opacity-90 ${selectedId === r.id ? 'bg-tint-purple border-l-2 border-primary' : 'hover:bg-tint-purple/40'}`}
                >
                  <h4 className={`text-sm font-bold leading-tight ${selectedId === r.id ? 'text-primary' : 'text-foreground'}`}>{r.title}</h4>
                  <p className="text-[11px] text-muted-foreground mt-1">{r.date}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: report detail */}
        <div className="lg:w-2/3">
          {!selectedId ? (
            <div className="bg-card border border-dashed rounded-xl shadow-card p-10 flex flex-col items-center justify-center text-center h-full min-h-[400px]">
              <div className="w-12 h-12 rounded-full bg-tint-purple flex items-center justify-center mb-3">
                <FileText className="text-primary" size={24} />
              </div>
              <p className="text-sm font-bold text-foreground">Select a report to view its details</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">Reports are generated automatically from every dashboard built from your CSV datasets.</p>
            </div>
          ) : detailLoading ? (
            <div className="bg-card border rounded-xl shadow-card p-10 flex flex-col items-center justify-center h-full min-h-[400px] space-y-4">
              <div className="w-10 h-10 rounded-full border-2 border-border border-t-primary animate-spin"></div>
              <p className="text-sm text-muted-foreground">Loading report...</p>
            </div>
          ) : !report ? (
            <div className="bg-card border rounded-xl shadow-card p-10 text-center text-sm text-muted-foreground">
              Report not found.
            </div>
          ) : (
            <ReportDetail
              report={report}
              copied={copied}
              onCopy={handleCopy}
              onDownload={() => handleDownload(report)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ReportDetail({ report, copied, onCopy, onDownload }) {
  const isDemo = report.is_demo;
  const c = report.content || {};
  const dataset = isDemo ? report.dataset : (c.dataset_filename || report.dataset_filename);
  const records = isDemo ? '—' : (c.records ?? report.records);
  const columns = isDemo ? '—' : (c.columns ?? report.columns);
  const quality = c.data_quality;

  return (
    <div className="bg-tint-blue border rounded-xl shadow-card overflow-hidden">
      {/* Header */}
      <div className="gradient-composer border-b border-border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <h2 className="text-lg font-bold text-foreground">{isDemo ? report.title : c.title || report.title}</h2>
            <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold uppercase rounded-md border border-primary/20">
              {isDemo ? 'Demo' : 'Generated'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1 font-mono bg-surface px-2 py-1 rounded border"><Database size={11} /> {dataset}</span>
            {!isDemo && <span className="flex items-center gap-1"><Activity size={11} /> {records} records · {columns} cols</span>}
            <span className="flex items-center gap-1"><Calendar size={11} /> {_fmtDate(report.created_at)}</span>
          </div>
          {!isDemo && report.task_description && (
            <p className="text-[11px] text-foreground-secondary mt-2">Task: {report.task_description}</p>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={onCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 border rounded-md text-xs font-semibold hover:bg-surface transition-colors"
          >
            {copied ? <CheckCircle2 size={14} className="text-success" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            onClick={onDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white rounded-md text-xs font-semibold hover:bg-primary-hover shadow-sm transition-colors"
          >
            <Download size={14} /> Download
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="p-5 border-b border-border">
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
          <Sparkles size={13} className="text-primary" /> Summary
        </h3>
        <p className="text-sm text-foreground-secondary leading-relaxed">
          {isDemo ? report.content.split('\n')[0] : c.summary || report.summary}
        </p>
      </div>

      {isDemo ? (
        <div className="p-5">
          <div className="prose prose-sm max-w-none text-foreground-secondary whitespace-pre-wrap">
            {report.content}
          </div>
        </div>
      ) : (
        <div className="p-5 space-y-7">
          {/* Data quality */}
          {quality && (
            <Section icon={<Activity size={14} />} title="Data Quality Summary">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Metric label="Completeness" value={`${quality.completeness}%`} tone="mint" />
                <Metric label="Missing Values" value={String(quality.missing_values)} tone="orange" />
                <Metric label="Duplicate Rows" value={String(quality.duplicates)} tone="pink" />
                <Metric label="Fields" value={String(quality.fields)} tone="blue" />
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground mb-1">
                  <span>Completeness</span><span>{quality.completeness}%</span>
                </div>
                <div className="h-2 rounded-full bg-tint-purple overflow-hidden border border-border">
                  <div className="h-full rounded-full gradient-brand" style={{ width: `${quality.completeness}%` }}></div>
                </div>
              </div>
            </Section>
          )}

          {/* Key statistics */}
          {c.key_statistics && c.key_statistics.length > 0 && (
            <Section icon={<TrendingUp size={14} />} title="Key Statistical Findings">
              <div className="overflow-x-auto border border-border rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-bold border-b border-border">Column</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border text-right">Count</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border text-right">Mean</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border text-right">Std</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border text-right">Min</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border text-right">Max</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {c.key_statistics.map((s, i) => (
                      <tr key={i} className="hover:bg-surface/30 transition-colors">
                        <td className="px-3 py-2.5 font-mono font-semibold text-foreground">{s.column}</td>
                        <td className="px-3 py-2.5 text-right text-muted-foreground">{s.count}</td>
                        <td className="px-3 py-2.5 text-right text-accent-blue font-semibold">{s.mean}</td>
                        <td className="px-3 py-2.5 text-right text-muted-foreground">{s.std}</td>
                        <td className="px-3 py-2.5 text-right text-foreground">{s.min}</td>
                        <td className="px-3 py-2.5 text-right text-foreground">{s.max}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {/* Findings */}
          {c.findings && c.findings.length > 0 && (
            <Section icon={<Sparkles size={14} />} title="Key Findings">
              <ul className="space-y-2">
                {c.findings.map((f, i) => (
                  <li key={i} className="flex gap-2 text-sm text-foreground-secondary">
                    <CheckCircle2 size={15} className="text-accent-emerald shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{f}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Trends */}
          {c.trends && c.trends.length > 0 && (
            <Section icon={<TrendingUp size={14} />} title="Trends & Patterns">
              <ul className="space-y-2">
                {c.trends.map((t, i) => (
                  <li key={i} className="flex gap-2 text-sm text-foreground-secondary">
                    <Activity size={15} className="text-accent-cyan shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{t}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Column observations */}
          {c.column_observations && c.column_observations.length > 0 && (
            <Section icon={<Columns3 size={14} />} title="Column-wise Observations">
              <div className="overflow-x-auto border border-border rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-bold border-b border-border">Column</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border">Type</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border">Nulls</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border">Observation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {c.column_observations.map((o, i) => (
                      <tr key={i} className="hover:bg-surface/30 transition-colors">
                        <td className="px-3 py-2.5 font-mono font-semibold text-foreground">{o.column}</td>
                        <td className="px-3 py-2.5"><span className="bg-tint-blue px-1.5 py-0.5 rounded border border-border text-[10px] font-semibold">{o.type}</span></td>
                        <td className={`px-3 py-2.5 font-semibold ${o.nulls > 0 ? 'text-warning' : 'text-success'}`}>{o.nulls}</td>
                        <td className="px-3 py-2.5 text-muted-foreground">{o.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {/* Visual summaries */}
          {c.visual_summaries && c.visual_summaries.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Activity size={14} /> Visual Summaries
              </h3>
              <div className="grid grid-cols-1 gap-5">
                {c.visual_summaries.map((s, i) => (
                  <div key={i} className="bg-card border rounded-xl p-5 shadow-card flex flex-col h-[300px]">
                    <h4 className="text-sm font-bold text-foreground mb-3 shrink-0">{s.title}</h4>
                    <div className="flex-1 w-full min-h-0 relative">{_renderChart(s)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {c.recommendations && c.recommendations.length > 0 && (
            <Section icon={<Lightbulb size={14} />} title="Actionable Recommendations">
              <ul className="space-y-2">
                {c.recommendations.map((r, i) => (
                  <li key={i} className="flex gap-2 text-sm text-foreground-secondary">
                    <Lightbulb size={15} className="text-warning shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{r}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ icon, title, children }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
        <span className="text-primary">{icon}</span> {title}
      </h3>
      {children}
    </div>
  );
}

function Metric({ label, value, tone }) {
  const tones = {
    mint: 'bg-tint-mint border-emerald/20',
    orange: 'bg-tint-orange border-orange/20',
    pink: 'bg-tint-pink border-pink/20',
    blue: 'bg-tint-blue border-blue/20',
    purple: 'bg-tint-purple border-purple/20',
  };
  return (
    <div className={`${tones[tone] || tones.blue} border rounded-lg p-3 text-center`}>
      <p className="text-[10px] uppercase font-bold text-muted-foreground">{label}</p>
      <p className="text-lg font-bold text-foreground mt-0.5">{value}</p>
    </div>
  );
}
