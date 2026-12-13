import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, Play, X, File, CheckCircle2, BrainCircuit, Database, Mail, Sparkles, ArrowRight, LayoutDashboard } from 'lucide-react';

export default function NewTask({ onDashboardGenerated }) {
  const [taskPrompt, setTaskPrompt] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [executionState, setExecutionState] = useState('idle'); 
  const [currentAgentIndex, setCurrentAgentIndex] = useState(-1);
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [pipelineAgents, setPipelineAgents] = useState([]);
  
  const fileInputRef = useRef(null);

  const handleQuickTask = (text) => {
    setTaskPrompt(text);
    setErrorMsg('');
  };

  const validateFile = (file) => {
    if (!file) return false;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setErrorMsg('Only CSV files are supported.');
      return false;
    }
    if (file.size > 50 * 1024 * 1024) {
      setErrorMsg('File size must be 50MB or less.');
      return false;
    }
    return true;
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
      setErrorMsg('');
    }
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
      setErrorMsg('');
    }
  };

  const [analysisResult, setAnalysisResult] = useState(null);

  const handleRun = async () => {
    if (!taskPrompt.trim()) {
      setErrorMsg('Please enter a task.');
      return;
    }
    if (!selectedFile) {
      setErrorMsg('Please upload a CSV file.');
      return;
    }

    setErrorMsg('');
    setExecutionState('planning');
    setGeneratedPlan(null);
    setAnalysisResult(null);
    setPipelineAgents(['AI Planner', 'Data Agent', 'Dashboard Agent', 'Report Agent', 'Email Agent']);
    setCurrentAgentIndex(0);

    try {
      // 1. Call AI Planner (Simulated)
      await new Promise(r => setTimeout(r, 1500));
      
      setGeneratedPlan({
        goal: taskPrompt,
        summary: "Analyzed request and generated simulated execution plan.",
        steps: [
          { order: 1, agent: "Data Agent", task: "Analyze CSV dataset with Pandas.", priority: "required" },
          { order: 2, agent: "Report Agent", task: "Generate summary report.", priority: "optional" },
          { order: 3, agent: "Email Agent", task: "Distribute findings.", priority: "optional" }
        ]
      });

      // 2. Data Agent (REAL FastAPI + Pandas)
      setExecutionState('running');
      setCurrentAgentIndex(1);
      
      const formData = new FormData();
      formData.append('task', taskPrompt);
      formData.append('file', selectedFile);

      const analyzeRes = await fetch('/api/analyze-csv', {
        method: 'POST',
        body: formData
      });
      
      if (!analyzeRes.ok) {
         throw new Error('Data Agent failed to analyze CSV. Is the backend running?');
      }
      
      const analyzeData = await analyzeRes.json();
      if (!analyzeData.success) {
         throw new Error(analyzeData.detail || 'Data analysis failed.');
      }
      
      setAnalysisResult(analyzeData.metadata);

      // 3. Dashboard Agent (REAL FastAPI + Pandas, persisted to SQLite)
      setCurrentAgentIndex(2);

      const dashFormData = new FormData();
      dashFormData.append('file', selectedFile);
      dashFormData.append('task', taskPrompt);
      dashFormData.append('metadata', JSON.stringify(analyzeData.metadata));
      if (analyzeData.task_id) {
        dashFormData.append('task_id', analyzeData.task_id);
      }

      const dashRes = await fetch('/api/dashboard', {
        method: 'POST',
        body: dashFormData
      });

      if (!dashRes.ok) {
        throw new Error('Dashboard Agent failed to generate the dashboard. Is the backend running?');
      }

      const dashData = await dashRes.json();
      if (!dashData.success) {
        throw new Error(dashData.detail || 'Dashboard generation failed.');
      }

      const generatedDashboard = dashData.dashboard;

      // 4. Report Agent (Simulated)
      setCurrentAgentIndex(3);
      await new Promise(r => setTimeout(r, 1200));

      // 5. Email Agent (Simulated)
      setCurrentAgentIndex(4);
      await new Promise(r => setTimeout(r, 1200));

      // 6. Final Result — hand the persisted dashboard to the app
      setExecutionState('completed');
      onDashboardGenerated(generatedDashboard);

    } catch (error) {
      setErrorMsg(error.message);
      setExecutionState('error');
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-purple-500 flex items-center justify-center shadow-lg shadow-primary/20">
          <Sparkles className="text-white" size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">What would you like to do with your CSV?</h1>
          <p className="text-sm text-foreground-secondary mt-1">
            Describe your task in natural language. AutoPilot AI will plan and execute it for you.
          </p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-[0_4px_20px_rgba(0,0,0,0.2)] space-y-6 relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-cyan-400 to-purple-500 opacity-75"></div>
        
        {errorMsg && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-xl font-bold flex items-center gap-2">
            <X size={16} /> {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-sm font-bold text-foreground mb-2">Natural Language Task Prompt</label>
          <div className="relative">
            <textarea 
              value={taskPrompt}
              onChange={(e) => setTaskPrompt(e.target.value)}
              disabled={executionState === 'planning' || executionState === 'running'}
              placeholder="e.g. Find accounts with churn risk score above 0.7 and summarize the dataset."
              className="w-full h-32 p-4 bg-surface border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary focus:shadow-[0_0_15px_rgba(99,102,241,0.15)] outline-none transition-all resize-none text-sm text-foreground disabled:opacity-50"
            />
          </div>
        </div>

        <div>
           <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-3">Example Quick-Start Tasks</label>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             {[
               { text: "Analyze churn risk and generate a dashboard.", color: "hover:border-purple-500/50 hover:bg-purple-500/10" },
               { text: "Create a financial report from Q3 expenses.", color: "hover:border-green-500/50 hover:bg-green-500/10" },
               { text: "Profile data quality of this new dataset.", color: "hover:border-cyan-500/50 hover:bg-cyan-500/10" }
             ].map((item, i) => (
               <button 
                 key={i}
                 onClick={() => handleQuickTask(item.text)}
                 disabled={executionState === 'planning' || executionState === 'running'}
                 className={`p-4 border border-border rounded-xl transition-all text-left disabled:opacity-50 group/btn ${item.color}`}
               >
                 <p className="text-xs font-medium text-foreground-secondary group-hover/btn:text-foreground transition-colors">{item.text}</p>
               </button>
             ))}
           </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-foreground mb-2">Upload Tabular Dataset (.csv)</label>
          <input 
            type="file" 
            accept=".csv,text/csv" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
          />
          
          {!selectedFile ? (
            <div 
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer ${dragOver ? 'border-cyan-400 bg-cyan-400/10 shadow-[0_0_20px_rgba(6,182,212,0.1)]' : 'border-border bg-surface hover:bg-surface/80 hover:border-primary/50'}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className={`w-12 h-12 rounded-full mb-3 flex items-center justify-center transition-colors ${dragOver ? 'bg-cyan-400/20 text-cyan-400' : 'bg-background text-muted-foreground'}`}>
                <UploadCloud size={24} />
              </div>
              <p className="text-sm font-bold text-foreground">Click or drag CSV file to upload</p>
              <p className="text-xs text-muted-foreground mt-1">Max size: 50MB</p>
              
              <div className="mt-4 px-4 py-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-xs font-bold shadow-md hover:shadow-lg hover:scale-105 transition-all">
                Browse Files
              </div>
            </div>
          ) : (
            <div className="border border-border rounded-xl p-4 bg-surface flex items-center justify-between group/file hover:border-cyan-500/50 hover:shadow-[0_0_15px_rgba(6,182,212,0.1)] transition-all">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-cyan-500/20 rounded-lg">
                  <File size={20} className="text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">{formatSize(selectedFile.size)}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedFile(null)}
                disabled={executionState === 'planning' || executionState === 'running'}
                className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/20 rounded-lg transition-colors disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>
          )}
        </div>

        <button 
          onClick={handleRun}
          disabled={executionState === 'planning' || executionState === 'running'}
          className="w-full flex items-center justify-center gap-2 py-4 bg-gradient-to-r from-primary to-purple-500 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:scale-[1.01] transition-all disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed"
        >
          {executionState === 'planning' || executionState === 'running' ? (
            <>Running Automation Pipeline...</>
          ) : executionState === 'error' ? (
            <><Play size={18} fill="currentColor" /> Retry Automation</>
          ) : (
            <><Play size={18} fill="currentColor" /> Run Multi-Agent Automation</>
          )}
        </button>

        {(executionState !== 'idle' && pipelineAgents.length > 0) && (
          <div className="pt-6 mt-6 border-t border-border">
            <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-6 flex items-center gap-2">
              <BrainCircuit size={14} /> Agent Execution Pipeline
            </h3>
            
            <div className="flex flex-col md:flex-row gap-4 justify-between relative">
              {/* Desktop connecting line */}
              <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-border -translate-y-1/2 z-0"></div>
              
              {pipelineAgents.map((agent, i) => {
                const isCompleted = executionState === 'completed' || (currentAgentIndex > i && executionState !== 'error');
                const isRunning = (executionState === 'planning' && i === 0) || (executionState === 'running' && currentAgentIndex === i);
                const isError = executionState === 'error' && (currentAgentIndex === i || (i === 0 && currentAgentIndex === -1) || (i === 0 && currentAgentIndex === 0));
                const isWaiting = !isCompleted && !isRunning && !isError;

                let agentColor = 'text-muted-foreground';
                let agentBg = 'bg-surface border-border';
                let Icon = Sparkles;
                
                if (agent === 'AI Planner') {
                  agentColor = isWaiting ? 'text-purple-500/50' : 'text-purple-400';
                  agentBg = isRunning ? 'bg-purple-500/20 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.2)]' : isCompleted ? 'bg-surface border-purple-500/30' : 'bg-surface border-border';
                  Icon = BrainCircuit;
                } else if (agent === 'Data Agent') {
                  agentColor = isWaiting ? 'text-cyan-500/50' : 'text-cyan-400';
                  agentBg = isRunning ? 'bg-cyan-500/20 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : isCompleted ? 'bg-surface border-cyan-500/30' : 'bg-surface border-border';
                  Icon = Database;
                } else if (agent === 'Dashboard Agent') {
                  agentColor = isWaiting ? 'text-blue-500/50' : 'text-blue-400';
                  agentBg = isRunning ? 'bg-blue-500/20 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]' : isCompleted ? 'bg-surface border-blue-500/30' : 'bg-surface border-border';
                  Icon = LayoutDashboard;
                } else if (agent === 'Report Agent') {
                  agentColor = isWaiting ? 'text-green-500/50' : 'text-green-400';
                  agentBg = isRunning ? 'bg-green-500/20 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]' : isCompleted ? 'bg-surface border-green-500/30' : 'bg-surface border-border';
                  Icon = FileText;
                } else if (agent === 'Email Agent') {
                  agentColor = isWaiting ? 'text-orange-500/50' : 'text-orange-400';
                  agentBg = isRunning ? 'bg-orange-500/20 border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.2)]' : isCompleted ? 'bg-surface border-orange-500/30' : 'bg-surface border-border';
                  Icon = Mail;
                }
                
                if (isError) {
                  agentBg = 'bg-destructive/20 border-destructive shadow-[0_0_15px_rgba(239,68,68,0.2)]';
                  agentColor = 'text-destructive';
                }

                return (
                  <div key={`${agent}-${i}`} className={`flex-1 flex flex-col p-4 border rounded-xl z-10 transition-all duration-500 relative ${agentBg}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`p-2 rounded-lg ${isRunning ? agentColor.replace('text-', 'bg-').replace('-400', '-500/20') : 'bg-background'}`}>
                        <Icon size={18} className={agentColor} />
                      </div>
                      <div className="text-[10px] font-bold text-muted-foreground uppercase bg-background px-2 py-0.5 rounded-full border">
                        Step {i + 1}
                      </div>
                    </div>
                    <p className={`text-sm font-bold ${isWaiting ? 'text-muted-foreground' : isError ? 'text-destructive' : 'text-foreground'}`}>
                      {agent}
                    </p>
                    {agent === 'Data Agent' && (
                      <div className="mt-1">
                        <span className="text-[9px] font-bold text-cyan-400 bg-cyan-400/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                          REAL • Pandas Analysis
                        </span>
                      </div>
                    )}
                    {agent === 'Dashboard Agent' && (
                      <div className="mt-1">
                        <span className="text-[9px] font-bold text-blue-400 bg-blue-400/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                          REAL • Persisted to SQLite
                        </span>
                      </div>
                    )}
                    <div className="mt-2 text-xs font-semibold">
                      {isCompleted ? <span className="text-success flex items-center gap-1"><CheckCircle2 size={12}/> Completed</span> :
                       isError ? <span className="text-destructive flex items-center gap-1"><X size={12}/> Failed</span> :
                       (executionState === 'planning' && i === 0) ? <span className="text-purple-400 animate-pulse">Planning...</span> :
                       isRunning ? <span className={`${agentColor} animate-pulse`}>Running...</span> : 
                       <span className="text-muted-foreground">Pending</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(executionState === 'completed' && analysisResult) && (
          <div className="mt-6 border border-border rounded-xl bg-[#111827] overflow-hidden shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-gradient-to-r from-success/20 to-transparent p-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold text-success flex items-center gap-2">
                <CheckCircle2 size={18} /> CSV Analysis Complete
              </h3>
            </div>
            
            <div className="p-4 md:p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-surface border border-border p-4 rounded-xl">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mb-1">Filename</p>
                  <p className="text-sm text-foreground font-bold truncate" title={analysisResult.filename}>{analysisResult.filename}</p>
                </div>
                <div className="bg-surface border border-border p-4 rounded-xl">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mb-1">Dimensions</p>
                  <p className="text-sm text-foreground font-bold"><span className="text-cyan-400">{analysisResult.rows}</span> rows <br/> <span className="text-cyan-400">{analysisResult.columns}</span> cols</p>
                </div>
                <div className="bg-surface border border-border p-4 rounded-xl">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mb-1">Missing Values</p>
                  <p className={`text-sm font-bold ${analysisResult.missing_values > 0 ? 'text-warning' : 'text-success'}`}>{analysisResult.missing_values}</p>
                </div>
                <div className="bg-surface border border-border p-4 rounded-xl">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mb-1">Duplicate Rows</p>
                  <p className={`text-sm font-bold ${analysisResult.duplicates > 0 ? 'text-warning' : 'text-success'}`}>{analysisResult.duplicates}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs text-foreground font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-purple-500"></div> Numeric Columns
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {analysisResult.numeric_columns.map(col => (
                      <span key={col} className="px-2.5 py-1 bg-purple-500/10 text-purple-300 text-[11px] font-bold rounded-md border border-purple-500/20">{col}</span>
                    ))}
                    {analysisResult.numeric_columns.length === 0 && <span className="text-xs text-muted-foreground">None</span>}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-foreground font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-orange-500"></div> Categorical Columns
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {analysisResult.categorical_columns.map(col => (
                      <span key={col} className="px-2.5 py-1 bg-orange-500/10 text-orange-300 text-[11px] font-bold rounded-md border border-orange-500/20">{col}</span>
                    ))}
                    {analysisResult.categorical_columns.length === 0 && <span className="text-xs text-muted-foreground">None</span>}
                  </div>
                </div>
              </div>
              
              {analysisResult.statistics && Object.keys(analysisResult.statistics).length > 0 && (
                <div>
                  <p className="text-xs text-foreground font-bold uppercase tracking-wider mb-3">Basic Statistics</p>
                  <div className="overflow-x-auto border border-border rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface text-muted-foreground">
                        <tr>
                          <th className="p-3 border-b border-border font-bold">Metric</th>
                          {Object.keys(analysisResult.statistics).map(col => (
                            <th key={col} className="p-3 border-b border-border font-bold">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="bg-background text-foreground">
                        {['count', 'mean', 'std', 'min', 'max'].map((metric, idx) => (
                          <tr key={metric} className={idx % 2 === 0 ? 'bg-background' : 'bg-surface/30'}>
                            <td className="p-3 font-bold capitalize text-muted-foreground">{metric}</td>
                            {Object.keys(analysisResult.statistics).map(col => {
                              const val = analysisResult.statistics[col][metric];
                              return <td key={col} className="p-3 font-medium">{val !== undefined ? Number(val).toFixed(2) : '-'}</td>;
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
