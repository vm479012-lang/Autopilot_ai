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
  ListChecks,
  BookOpen,
  BarChart3,
  Table2,
  ShieldCheck,
  LineChart as LineIcon,
  Flame,
} from 'lucide-react';
import LineChartComponent from '../components/dashboard/LineChart';
import BarChartComponent from '../components/dashboard/BarChart';
import DonutChartComponent from '../components/dashboard/DonutChart';
import AreaChartComponent from '../components/dashboard/AreaChart';
import ScatterChartComponent from '../components/dashboard/ScatterChart';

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

function _normalizeContent(raw) {
  // Backward compatibility: older reports (Phase 1.5) store a flat structure
  // (key_statistics as a list of objects, findings as a list of strings, no
  // title_page / executive_summary / etc.). Normalize them into the new
  // professional structure so both old and new reports render correctly.
  const c = raw || {};
  if (c.title_page && c.executive_summary) return c; // already the new shape
  const keyStats = Array.isArray(c.key_statistics) ? {
    numeric: c.key_statistics.filter(s => s && typeof s === 'object'),
    categorical: [],
    grouped: [],
  } : c.key_statistics;
  const findings = Array.isArray(c.findings) ? c.findings.map(f =>
    typeof f === 'string'
      ? { title: 'Key Finding', explanation: f, evidence: 'Derived from the dataset analysis.', columns: [], significance: 'Supports the reported analysis.' }
      : f
  ) : c.findings;
  return {
    ...c,
    title_page: {
      title: c.title || raw.title || 'Data Analytics Report',
      dataset: c.dataset_filename || raw.dataset_filename,
      generated_at: raw.generated_at || raw.created_at,
      brand: 'AutoPilot AI',
      report_type: 'Data Analytics Report',
      task_name: raw.task_description || c.task_description || '',
    },
    executive_summary: {
      purpose: `This report presents an automated analysis of the dataset '${c.dataset_filename || 'dataset'}'.`,
      dataset_overview: `The dataset comprises ${c.records ?? '—'} records across ${c.columns ?? '—'} columns.`,
      key_findings: c.summary ? [c.summary] : ['Analysis completed on the uploaded dataset.'],
      observations: [],
      conclusion: c.summary || 'Analysis completed.',
      recommendations: [],
    },
    introduction: {
      background: `AutoPilot AI analysed the uploaded dataset '${c.dataset_filename || 'dataset'}'.`,
      problem_statement: 'Profile the dataset and derive findings and recommendations from the real data.',
      objectives: [],
      scope: `Analysis covers all ${c.records ?? '—'} records and ${c.columns ?? '—'} columns.`,
      questions: [],
    },
    dataset_overview: {
      filename: c.dataset_filename,
      records: c.records,
      columns: c.columns,
      column_names: [],
      data_types: {},
      numeric_columns: [],
      categorical_columns: [],
      numeric_count: 0,
      categorical_count: 0,
      missing_values: c.data_quality?.missing_values ?? 0,
      duplicates: c.data_quality?.duplicates ?? 0,
      completeness: c.data_quality?.completeness ?? 0,
      size_bytes: null,
      size_human: '—',
      date_column: null,
    },
    methodology: { steps: [] },
    eda: {
      descriptive_statistics: keyStats?.numeric || [],
      numeric_distributions: [],
      categorical_distributions: [],
      correlation: {},
      scatter: [],
      charts: c.visual_summaries || [],
    },
    key_statistics: keyStats || { numeric: [], categorical: [], grouped: [] },
    findings: findings || [],
    trends: c.trends || [],
    data_quality: c.data_quality || {},
    recommendations: c.recommendations || [],
    visual_summaries: c.visual_summaries || [],
  };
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
    const c = _normalizeContent(report.content);
    const tp = c.title_page || {};
    const exec = c.executive_summary || {};
    const intro = c.introduction || {};
    const ds = c.dataset_overview || {};
    const meth = c.methodology || {};
    const eda = c.eda || {};
    const ks = c.key_statistics || {};
    const dq = c.data_quality || {};
    const lines = [
      `# ${tp.title || c.title || report.title}`,
      '',
      `> **${tp.brand || 'AutoPilot AI'}** · ${tp.report_type || 'Data Analytics Report'}`,
      '',
      `**Dataset:** ${tp.dataset || c.dataset_filename || report.dataset_filename}`,
      `**Associated Task:** ${tp.task_name || report.task_description || '—'}`,
      `**Generated:** ${_fmtDate(report.created_at)}`,
      '',
      '---',
      '',
      `## B. Executive Summary`,
      '',
      `**Purpose:** ${exec.purpose || '—'}`,
      '',
      `**Dataset Overview:** ${exec.dataset_overview || '—'}`,
      '',
      `**Key Findings:**`,
      ...(exec.key_findings || []).map(f => `- ${f}`),
      '',
      `**Observations:**`,
      ...(exec.observations || []).map(o => `- ${o}`),
      '',
      `**Conclusion:** ${exec.conclusion || '—'}`,
      '',
      `**Recommendations:**`,
      ...(exec.recommendations || []).map(r => `- ${r}`),
      '',
      '---',
      '',
      `## C. Introduction`,
      '',
      `**Background:** ${intro.background || '—'}`,
      '',
      `**Problem Statement:** ${intro.problem_statement || '—'}`,
      '',
      `**Objectives:**`,
      ...(intro.objectives || []).map(o => `- ${o}`),
      '',
      `**Scope:** ${intro.scope || '—'}`,
      '',
      `**Questions Addressed:**`,
      ...(intro.questions || []).map(q => `- ${q}`),
      '',
      '---',
      '',
      `## D. Dataset Overview`,
      '',
      `- **Filename:** ${ds.filename || '—'}`,
      `- **Records:** ${ds.records ?? '—'}  **Columns:** ${ds.columns ?? '—'}`,
      `- **Numeric columns:** ${ds.numeric_count ?? 0}  **Categorical columns:** ${ds.categorical_count ?? 0}`,
      `- **Missing values:** ${ds.missing_values ?? '—'}  **Duplicates:** ${ds.duplicates ?? '—'}`,
      `- **Completeness:** ${ds.completeness ?? '—'}%  **Size:** ${ds.size_human || '—'}`,
      `- **Date column:** ${ds.date_column || 'None detected'}`,
      '',
      `**Column Names:**`,
      ...(ds.column_names || []).map(n => `- ${n}`),
      '',
      `**Data Types:**`,
      ...Object.entries(ds.data_types || {}).map(([k, v]) => `- ${k}: ${v}`),
      '',
      '---',
      '',
      `## E. Methodology`,
      '',
      ...(meth.steps || []).map(s => `- **${s.step}:** ${s.description}`),
      '',
      '---',
      '',
      `## F. Exploratory Data Analysis`,
      '',
      `### Descriptive Statistics`,
      '',
      '| Column | Count | Mean | Median | Std | Min | Max | Q1 | Q3 |',
      '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
      ...(eda.descriptive_statistics || []).map(s => `| ${s.column} | ${s.count} | ${s.mean} | ${s.median} | ${s.std} | ${s.min} | ${s.max} | ${s.q1} | ${s.q3} |`),
      '',
      `### Categorical Distributions`,
      '',
      ...(eda.categorical_distributions || []).map(d => `- **${d.column}** (${d.unique_count} unique): ${(d.frequency || []).map(f => `${f.category}=${f.count}`).join(', ')}`),
      '',
      `### Correlation`,
      '',
      ...(Object.keys(eda.correlation || {}).length ? Object.entries(eda.correlation).map(([row, cols]) => `- **${row}**: ${Object.entries(cols).map(([c, v]) => `${c}=${v}`).join(', ')}`) : ['- Correlation analysis was not applicable (fewer than two numeric columns).']),
      '',
      '---',
      '',
      `## G. Key Statistical Findings`,
      '',
      `### Numeric Columns`,
      '',
      '| Column | Count | Mean | Median | Std | Min | Max |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...(ks.numeric || []).map(s => `| ${s.column} | ${s.count} | ${s.mean} | ${s.median} | ${s.std} | ${s.min} | ${s.max} |`),
      '',
      `### Categorical Columns`,
      '',
      '| Column | Unique | Most Frequent | Least Frequent |',
      '| --- | --- | --- | --- |',
      ...(ks.categorical || []).map(s => `| ${s.column} | ${s.unique_count} | ${s.most_frequent} (${s.most_frequent_count}) | ${s.least_frequent ?? '—'} (${s.least_frequent_count ?? '—'}) |`),
      '',
      `### Grouped Comparisons`,
      '',
      ...(ks.grouped || []).map(g => {
        const vals = (g.values || []).map(v => `- **${v.group}**: mean=${v.mean}, median=${v.median}, count=${v.count}`).join('\n') || '- —';
        return `**Grouped by ${g.group_column} (metric: ${g.metric_column}; aggregations: ${(g.aggregations || []).join(', ')})**\n${vals}`;
      }),
      '',
      '---',
      '',
      `## H. Key Findings and Insights`,
      '',
      ...(c.findings || []).map(f => `- **${f.title}:** ${f.explanation} _Evidence: ${f.evidence}_ _Significance: ${f.significance}_`),
      '',
      '---',
      '',
      `## I. Trends and Patterns`,
      '',
      ...(c.trends || []).map(t => `- ${t}`),
      '',
      '---',
      '',
      `## J. Data Quality Assessment`,
      '',
      `- **Completeness:** ${dq.completeness ?? '—'}%`,
      `- **Missing values:** ${dq.missing_values ?? '—'}`,
      `- **Duplicates:** ${dq.duplicates ?? '—'}`,
      `- **Type consistency:** ${dq.type_consistency || '—'}`,
      `- **Invalid values:** ${dq.invalid_values || '—'}`,
      `- **Outliers:** ${dq.outlier_detail || '—'}`,
      `- **Limitations:** ${(dq.limitations || []).join(' ')}`,
      '',
      '---',
      '',
      `## K. Recommendations`,
      '',
      ...(c.recommendations || []).map(r => `- ${r}`),
      '',
    ];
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
      .then(res => { if (!res.ok) throw new Error('not found'); return res.json(); }
      )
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
  const c = isDemo ? (report.content || {}) : _normalizeContent(report.content);
  const tp = c.title_page || {};
  const exec = c.executive_summary || {};
  const intro = c.introduction || {};
  const ds = c.dataset_overview || {};
  const meth = c.methodology || {};
  const eda = c.eda || {};
  const ks = c.key_statistics || {};
  const dq = c.data_quality || {};
  const dataset = isDemo ? report.dataset : (tp.dataset || c.dataset_filename || report.dataset_filename);
  const records = isDemo ? '—' : (c.records ?? report.records);
  const columns = isDemo ? '—' : (c.columns ?? report.columns);

  return (
    <div className="bg-tint-blue border rounded-xl shadow-card overflow-hidden">
      {/* Header / Title Page */}
      <div className="gradient-composer border-b border-border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <h2 className="text-lg font-bold text-foreground">{isDemo ? report.title : tp.title || c.title || report.title}</h2>
            <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold uppercase rounded-md border border-primary/20">
              {isDemo ? 'Demo' : 'Generated'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1 font-mono bg-surface px-2 py-1 rounded border"><Database size={11} /> {dataset}</span>
            {!isDemo && <span className="flex items-center gap-1"><Activity size={11} /> {records} records · {columns} cols</span>}
            <span className="flex items-center gap-1"><Calendar size={11} /> {_fmtDate(report.created_at)}</span>
          </div>
          {!isDemo && tp.task_name && (
            <p className="text-[11px] text-foreground-secondary mt-2">Task: {tp.task_name}</p>
          )}
          {!isDemo && (
            <p className="text-[11px] text-muted-foreground mt-1">
              {tp.brand} · {tp.report_type}
            </p>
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

      {isDemo ? (
        <div className="p-5">
          <div className="prose prose-sm max-w-none text-foreground-secondary whitespace-pre-wrap">
            {report.content}
          </div>
        </div>
      ) : (
        <div className="p-5 space-y-7">
          {/* B. Executive Summary */}
          {exec.purpose && (
            <Section icon={<Sparkles size={14} />} title="Executive Summary" subtitle="Purpose, overview, findings, observations, conclusions and recommendations">
              <div className="space-y-3">
                <p className="text-sm text-foreground-secondary leading-relaxed"><span className="font-bold text-foreground">Purpose: </span>{exec.purpose}</p>
                <p className="text-sm text-foreground-secondary leading-relaxed"><span className="font-bold text-foreground">Dataset Overview: </span>{exec.dataset_overview}</p>
                {exec.key_findings?.length > 0 && (
                  <BulletList icon={<CheckCircle2 size={14} className="text-accent-emerald" />} items={exec.key_findings} />
                )}
                {exec.observations?.length > 0 && (
                  <BulletList icon={<Activity size={14} className="text-accent-cyan" />} items={exec.observations} title="Observations" />
                )}
                <p className="text-sm text-foreground-secondary leading-relaxed"><span className="font-bold text-foreground">Conclusion: </span>{exec.conclusion}</p>
                {exec.recommendations?.length > 0 && (
                  <BulletList icon={<Lightbulb size={14} className="text-warning" />} items={exec.recommendations} title="Key Recommendations" />
                )}
              </div>
            </Section>
          )}

          {/* C. Introduction */}
          {intro.background && (
            <Section icon={<BookOpen size={14} />} title="Introduction">
              <div className="space-y-3">
                <p className="text-sm text-foreground-secondary leading-relaxed"><span className="font-bold text-foreground">Background: </span>{intro.background}</p>
                <p className="text-sm text-foreground-secondary leading-relaxed"><span className="font-bold text-foreground">Problem Statement: </span>{intro.problem_statement}</p>
                {intro.objectives?.length > 0 && (
                  <BulletList icon={<ListChecks size={14} className="text-primary" />} items={intro.objectives} title="Objectives" />
                )}
                <p className="text-sm text-foreground-secondary leading-relaxed"><span className="font-bold text-foreground">Scope: </span>{intro.scope}</p>
                {intro.questions?.length > 0 && (
                  <BulletList icon={<ListChecks size={14} className="text-primary" />} items={intro.questions} title="Questions Addressed" />
                )}
              </div>
            </Section>
          )}

          {/* D. Dataset Overview */}
          <Section icon={<Database size={14} />} title="Dataset Overview">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <Metric label="Records" value={String(ds.records ?? '—')} tone="blue" />
              <Metric label="Columns" value={String(ds.columns ?? '—')} tone="purple" />
              <Metric label="Numeric" value={String(ds.numeric_count ?? 0)} tone="mint" />
              <Metric label="Categorical" value={String(ds.categorical_count ?? 0)} tone="orange" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <Metric label="Missing Values" value={String(ds.missing_values ?? '—')} tone="orange" />
              <Metric label="Duplicates" value={String(ds.duplicates ?? '—')} tone="pink" />
              <Metric label="Completeness" value={`${ds.completeness ?? '—'}%`} tone="mint" />
              <Metric label="Size" value={ds.size_human || '—'} tone="blue" />
            </div>
            {ds.column_names?.length > 0 && (
              <div className="mb-4">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">Column Names</p>
                <div className="flex flex-wrap gap-1.5">
                  {ds.column_names.map((n, i) => (
                    <span key={i} className="bg-tint-purple border border-border text-[11px] font-mono px-2 py-1 rounded">{n}</span>
                  ))}
                </div>
              </div>
            )}
            {Object.keys(ds.data_types || {}).length > 0 && (
              <div className="overflow-x-auto border border-border rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-bold border-b border-border">Column</th>
                      <th className="px-3 py-2.5 font-bold border-b border-border">Data Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {Object.entries(ds.data_types).map(([col, dtype], i) => (
                      <tr key={i} className="hover:bg-surface/30 transition-colors">
                        <td className="px-3 py-2.5 font-mono font-semibold text-foreground">{col}</td>
                        <td className="px-3 py-2.5"><span className="bg-tint-blue px-1.5 py-0.5 rounded border border-border text-[10px] font-semibold">{dtype}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {/* E. Methodology */}
          {meth.steps?.length > 0 && (
            <Section icon={<ListChecks size={14} />} title="Methodology" subtitle="Methods actually performed in this analysis">
              <ol className="space-y-2.5">
                {meth.steps.map((s, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-foreground-secondary">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-tint-purple border border-border text-[11px] font-bold text-primary flex items-center justify-center">{i + 1}</span>
                    <span className="leading-relaxed"><span className="font-bold text-foreground">{s.step}:</span> {s.description}</span>
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {/* F. Exploratory Data Analysis */}
          {(eda.descriptive_statistics?.length > 0 || eda.categorical_distributions?.length > 0) && (
            <Section icon={<BarChart3 size={14} />} title="Exploratory Data Analysis" subtitle="Distributions, correlations and visual summaries">
              {eda.descriptive_statistics?.length > 0 && (
                <div className="mb-5">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Descriptive Statistics</h4>
                  <div className="overflow-x-auto border border-border rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-surface text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2.5 font-bold border-b border-border">Column</th>
                          <th className="px-3 py-2.5 font-bold border-b border-border text-right">Count</th>
                          <th className="px-3 py-2.5 font-bold border-b border-border text-right">Mean</th>
                          <th className="px-3 py-2.5 font-bold border-b border-border text-right">Median</th>
                          <th className="px-3 py-2.5 font-bold border-b border-border text-right">Std</th>
                          <th className="px-3 py-2.5 font-bold border-b border-border text-right">Min</th>
                          <th className="px-3 py-2.5 font-bold border-b border-border text-right">Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {eda.descriptive_statistics.map((s, i) => (
                          <tr key={i} className="hover:bg-surface/30 transition-colors">
                            <td className="px-3 py-2.5 font-mono font-semibold text-foreground">{s.column}</td>
                            <td className="px-3 py-2.5 text-right text-muted-foreground">{s.count}</td>
                            <td className="px-3 py-2.5 text-right text-accent-blue font-semibold">{s.mean}</td>
                            <td className="px-3 py-2.5 text-right text-foreground">{s.median}</td>
                            <td className="px-3 py-2.5 text-right text-muted-foreground">{s.std}</td>
                            <td className="px-3 py-2.5 text-right text-foreground">{s.min}</td>
                            <td className="px-3 py-2.5 text-right text-foreground">{s.max}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {eda.categorical_distributions?.length > 0 && (
                <div className="mb-5">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Categorical Distributions</h4>
                  <div className="space-y-2">
                    {eda.categorical_distributions.map((d, i) => (
                      <div key={i} className="bg-card border border-border rounded-lg p-3">
                        <p className="text-xs font-bold text-foreground mb-1.5">{d.column} <span className="text-muted-foreground font-normal">({d.unique_count} unique)</span></p>
                        <div className="flex flex-wrap gap-1.5">
                          {(d.frequency || []).slice(0, 12).map((f, j) => (
                            <span key={j} className="bg-tint-purple border border-border text-[10px] font-mono px-2 py-1 rounded">{f.category}: {f.count}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Object.keys(eda.correlation || {}).length > 0 && (
                <div className="mb-5">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Correlation Matrix</h4>
                  <CorrelationMatrix data={eda.correlation} />
                </div>
              )}

              {(eda.charts?.length > 0 || eda.scatter?.length > 0) && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2"><Activity size={13} /> Visual Summaries</h4>
                  <div className="grid grid-cols-1 gap-5">
                    {(eda.charts || []).map((s, i) => (
                      <div key={i} className="bg-card border rounded-xl p-5 shadow-card flex flex-col h-[300px]">
                        <h5 className="text-sm font-bold text-foreground mb-3 shrink-0">{s.title}</h5>
                        <div className="flex-1 w-full min-h-0 relative">{_renderChart(s)}</div>
                      </div>
                    ))}
                    {(eda.scatter || []).map((s, i) => (
                      <ScatterChartComponent key={i} title={s.title} data={s.points || []} />
                    ))}
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* G. Key Statistical Findings */}
          <Section icon={<TrendingUp size={14} />} title="Key Statistical Findings">
            {ks.numeric?.length > 0 && (
              <div className="mb-5">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Numeric Columns</h4>
                <div className="overflow-x-auto border border-border rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-surface text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2.5 font-bold border-b border-border">Column</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border text-right">Count</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border text-right">Mean</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border text-right">Median</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border text-right">Std</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border text-right">Min</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border text-right">Max</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {ks.numeric.map((s, i) => (
                        <tr key={i} className="hover:bg-surface/30 transition-colors">
                          <td className="px-3 py-2.5 font-mono font-semibold text-foreground">{s.column}</td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground">{s.count}</td>
                          <td className="px-3 py-2.5 text-right text-accent-blue font-semibold">{s.mean}</td>
                          <td className="px-3 py-2.5 text-right text-foreground">{s.median}</td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground">{s.std}</td>
                          <td className="px-3 py-2.5 text-right text-foreground">{s.min}</td>
                          <td className="px-3 py-2.5 text-right text-foreground">{s.max}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {ks.categorical?.length > 0 && (
              <div className="mb-5">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Categorical Columns</h4>
                <div className="overflow-x-auto border border-border rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-surface text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2.5 font-bold border-b border-border">Column</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border text-right">Unique</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border">Most Frequent</th>
                        <th className="px-3 py-2.5 font-bold border-b border-border">Least Frequent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {ks.categorical.map((s, i) => (
                        <tr key={i} className="hover:bg-surface/30 transition-colors">
                          <td className="px-3 py-2.5 font-mono font-semibold text-foreground">{s.column}</td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground">{s.unique_count}</td>
                          <td className="px-3 py-2.5 text-foreground">{s.most_frequent} ({s.most_frequent_count})</td>
                          <td className="px-3 py-2.5 text-foreground">{s.least_frequent ?? '—'} ({s.least_frequent_count ?? '—'})</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {ks.grouped?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Grouped Comparisons</h4>
                <div className="space-y-4">
                  {ks.grouped.map((g, i) => (
                    <div key={i} className="bg-card border border-border rounded-lg p-3">
                      <p className="text-xs font-bold text-foreground mb-2">
                        Grouped by <span className="font-mono text-accent-blue">{g.group_column}</span> · metric: <span className="font-mono text-accent-blue">{g.metric_column}</span> · aggregations: {g.aggregations?.join(', ')}
                      </p>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-surface text-muted-foreground">
                            <tr>
                              <th className="px-3 py-2 font-bold border-b border-border">Group</th>
                              <th className="px-3 py-2 font-bold border-b border-border text-right">Mean</th>
                              <th className="px-3 py-2 font-bold border-b border-border text-right">Median</th>
                              <th className="px-3 py-2 font-bold border-b border-border text-right">Count</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {(g.values || []).map((v, j) => (
                              <tr key={j} className="hover:bg-surface/30 transition-colors">
                                <td className="px-3 py-2 font-mono font-semibold text-foreground">{v.group}</td>
                                <td className="px-3 py-2 text-right text-accent-blue font-semibold">{v.mean}</td>
                                <td className="px-3 py-2 text-right text-foreground">{v.median}</td>
                                <td className="px-3 py-2 text-right text-muted-foreground">{v.count}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* H. Key Findings and Insights */}
          {c.findings?.length > 0 && (
            <Section icon={<Flame size={14} />} title="Key Findings and Insights">
              <div className="space-y-3">
                {c.findings.map((f, i) => (
                  <div key={i} className="bg-card border border-border rounded-lg p-3.5">
                    <h4 className="text-sm font-bold text-foreground mb-1.5">{f.title}</h4>
                    <p className="text-sm text-foreground-secondary leading-relaxed">{f.explanation}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
                      {f.evidence && <span className="text-muted-foreground"><span className="font-bold">Evidence:</span> {f.evidence}</span>}
                      {f.columns?.length > 0 && <span className="text-muted-foreground"><span className="font-bold">Columns:</span> {f.columns.join(', ')}</span>}
                      {f.significance && <span className="text-muted-foreground"><span className="font-bold">Significance:</span> {f.significance}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* I. Trends and Patterns */}
          {c.trends?.length > 0 && (
            <Section icon={<LineIcon size={14} />} title="Trends and Patterns">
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

          {/* J. Data Quality Assessment */}
          <Section icon={<ShieldCheck size={14} />} title="Data Quality Assessment">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <Metric label="Completeness" value={`${dq.completeness ?? '—'}%`} tone="mint" />
              <Metric label="Missing Values" value={String(dq.missing_values ?? '—')} tone="orange" />
              <Metric label="Duplicates" value={String(dq.duplicates ?? '—')} tone="pink" />
              <Metric label="Outliers" value={String(dq.outliers ?? '—')} tone="purple" />
            </div>
            <div className="space-y-2 text-sm text-foreground-secondary">
              <p><span className="font-bold text-foreground">Type consistency:</span> {dq.type_consistency}</p>
              <p><span className="font-bold text-foreground">Invalid values:</span> {dq.invalid_values}</p>
              {dq.outlier_detail && <p><span className="font-bold text-foreground">Outliers:</span> {dq.outlier_detail}</p>}
              {dq.limitations?.length > 0 && (
                <p><span className="font-bold text-foreground">Limitations:</span> {dq.limitations.join(' ')}</p>
              )}
            </div>
          </Section>

          {/* K. Recommendations */}
          {c.recommendations?.length > 0 && (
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

          {/* Column-wise observations (retained) */}
          {c.column_observations?.length > 0 && (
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
        </div>
      )}
    </div>
  );
}

function Section({ icon, title, subtitle, children }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
        <span className="text-primary">{icon}</span> {title}
      </h3>
      {subtitle && <p className="text-[11px] text-muted-foreground mb-3 -mt-1">{subtitle}</p>}
      {children}
    </div>
  );
}

function BulletList({ icon, items, title }) {
  return (
    <div>
      {title && <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">{title}</p>}
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm text-foreground-secondary">
            <span className="shrink-0 mt-0.5">{icon}</span>
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CorrelationMatrix({ data }) {
  const rows = Object.keys(data);
  if (!rows.length) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-center">
        <thead>
          <tr>
            <th className="px-2 py-1.5 font-bold text-muted-foreground border-b border-border"></th>
            {rows.map((r, i) => (
              <th key={i} className="px-2 py-1.5 font-bold text-muted-foreground border-b border-border font-mono">{r}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              <td className="px-2 py-1.5 font-mono font-bold text-foreground border-b border-border text-left">{row}</td>
              {rows.map((col, j) => {
                const v = data[row]?.[col];
                if (v === null || v === undefined) return <td key={j} className="px-2 py-1.5 border-b border-border text-muted-foreground">—</td>;
                const abs = Math.abs(v);
                const bg = abs >= 0.7 ? 'var(--chart-4)' : abs >= 0.4 ? 'var(--chart-2)' : 'var(--tint-purple, #E9E2FF)';
                const fg = abs >= 0.7 ? '#fff' : 'var(--foreground)';
                return (
                  <td key={j} className="px-2 py-1.5 border-b border-border font-mono font-semibold rounded-sm" style={{ backgroundColor: bg, color: fg }}>{Number(v).toFixed(2)}</td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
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
