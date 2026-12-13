import React, { useState } from 'react';
import { FileText, Download, Copy, Calendar, CheckCircle2 } from 'lucide-react';

const mockReports = [
  { id: '1', title: 'Q3 Customer Retention Summary', date: 'Oct 24, 2026', dataset: 'customer_data_q3.csv', content: `Overall customer retention for Q3 remained stable at 94.2%. However, the automated analysis identified a concerning trend among early-stage enterprise accounts.

Key Findings:
- Accounts with MRR > $5,000 exhibit a 15% higher churn risk if their weekly login average drops below 2.
- The "Advanced Analytics" module strongly correlates with retention, improving customer lifespan by an average of 8 months.
- Missing data in the last_login_date column for 3 recent onboardings requires immediate data hygiene review.` },
  { id: '2', title: 'Marketing Spend Efficiency', date: 'Oct 15, 2026', dataset: 'marketing_q3.csv', content: `Marketing ROI for Q3 showed a 12% improvement over Q2.

Key Findings:
- Social media ad spend yielded the highest conversion rate at 4.2%.
- Cost per acquisition (CPA) decreased by $15.` }
];

export default function Reports({ initialReportId }) {
  const [selectedId, setSelectedId] = useState(initialReportId || mockReports[0].id);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const report = mockReports.find(r => r.id === selectedId) || mockReports[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(report.content).then(() => {
      setCopied(true);
      setErrorMsg('');
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      setErrorMsg('Unable to copy report.');
    });
  };

  const handleDownload = () => {
    try {
      const dataStr = "data:text/markdown;charset=utf-8," + encodeURIComponent(`# ${report.title}

${report.content}`);
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `${report.title.replace(/ /g, '_')}.md`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      setErrorMsg('');
    } catch {
      setErrorMsg('Unable to download report.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Executive Reports</h1>
      </div>
      
      {errorMsg && (
        <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg font-medium">
          {errorMsg}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Column: Available Reports */}
        <div className="lg:w-1/3 bg-tint-purple border rounded-xl shadow-card overflow-hidden h-fit">
          <div className="p-3 bg-surface/50 border-b">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Available Reports</h3>
          </div>
          <div className="divide-y divide-border">
            {mockReports.map(r => (
              <div 
                key={r.id} 
                onClick={() => setSelectedId(r.id)}
                className={`p-4 cursor-pointer transition-colors ${selectedId === r.id ? 'bg-tint-blue border-l-2 border-primary' : 'hover:bg-tint-blue/40'}`}
              >
                <h4 className={`text-sm font-bold ${selectedId === r.id ? 'text-primary' : 'text-foreground'}`}>{r.title}</h4>
                <p className="text-[11px] text-muted-foreground mt-1">{r.date}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Report Detail */}
        <div className="lg:w-2/3 bg-tint-blue border rounded-xl shadow-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6 pb-6 border-b">
            <div>
              <h2 className="text-lg font-bold text-foreground mb-1">{report.title}</h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1"><FileText size={12}/> Report Agent v1.2</span>
                <span>Dataset: {report.dataset}</span>
                <span className="flex items-center gap-1"><Calendar size={12}/> {report.date}</span>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button 
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 border rounded-md text-xs font-semibold hover:bg-surface transition-colors"
              >
                {copied ? <CheckCircle2 size={14} className="text-success" /> : <Copy size={14}/>} 
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <button 
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white rounded-md text-xs font-semibold hover:bg-primary-hover shadow-sm transition-colors"
              >
                <Download size={14}/> Download
              </button>
            </div>
          </div>

          <div className="prose prose-sm max-w-none text-foreground-secondary whitespace-pre-wrap">
            {report.content}
          </div>
        </div>
      </div>
    </div>
  );
}
