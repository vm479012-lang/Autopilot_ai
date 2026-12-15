import React, { useState, useEffect, useRef } from 'react';
import { Search, Moon, Sun, Bell, Menu, X, User, Settings as SettingsIcon, LogOut, CheckCircle2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import MainDashboard from './pages/MainDashboard';
import NewTask from './pages/NewTask';
import Dashboards from './pages/Dashboards';
import DashboardDetail from './pages/DashboardDetail';
import TaskHistory from './pages/TaskHistory';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [selectedDashboard, setSelectedDashboard] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  
  // Theme State
  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('theme') || 'dark'; // default medium-dark
  });

  const setTheme = (newTheme) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);
  
  const [generatedDashboards, setGeneratedDashboards] = useState([]);
  const [dashboardsLoading, setDashboardsLoading] = useState(true);
  const [dashboardsError, setDashboardsError] = useState('');

  // Reports — generated from real dashboards via the backend.
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState('');

  // UI States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null); // 'search', 'notif', 'profile'
  const [searchQuery, setSearchQuery] = useState('');
  
  // Mock Notifications
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'CSV Analysis Complete', desc: 'churn_data_Q3.csv has been profiled.', time: '2m ago', read: false },
    { id: 2, title: 'Report Generated', desc: 'Financial Overview is ready.', time: '1h ago', read: false },
    { id: 3, title: 'Automation Complete', desc: 'Pipeline finished successfully.', time: '3h ago', read: true },
  ]);
  const unreadCount = notifications.filter(n => !n.read).length;

  const headerRef = useRef(null);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setActiveDropdown(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleNavigate = (view) => {
    setCurrentView(view);
    setSelectedDashboard(null);
    setSelectedReport(null);
    setIsSidebarOpen(false);
    setActiveDropdown(null);
  };

  const handleViewDashboard = (id) => {
    setSelectedDashboard(id);
    setCurrentView('dashboard_detail');
  };

  const handleViewReport = (id) => {
    setSelectedReport(id);
    setCurrentView('reports');
  };
  
  // Fetch persisted dashboards from the backend so they survive refreshes.
  const fetchDashboards = async () => {
    setDashboardsLoading(true);
    setDashboardsError('');
    try {
      const res = await fetch('/api/dashboards');
      if (!res.ok) throw new Error(`Failed to load dashboards (HTTP ${res.status})`);
      const data = await res.json();
      const mapped = (data.dashboards || []).map(d => ({
        id: d.dashboard_id,
        title: d.title,
        description: d.description,
        dataset: d.dataset_filename,
        records: String(d.records),
        cols: String(d.columns),
        quality: { completeness: d.completeness, missing: d.missing_values, duplicates: d.duplicates, fields: d.columns },
        created_at: d.created_at,
        is_demo: false,
      }));
      setGeneratedDashboards(mapped);
    } catch (err) {
      setDashboardsError(err.message);
    } finally {
      setDashboardsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboards();
  }, []);

  // Fetch persisted reports from the backend (one per generated dashboard).
  const fetchReports = async () => {
    setReportsLoading(true);
    setReportsError('');
    try {
      const res = await fetch('/api/reports');
      if (!res.ok) throw new Error(`Failed to load reports (HTTP ${res.status})`);
      const data = await res.json();
      const mapped = (data.reports || []).map(r => ({
        id: r.report_id,
        dashboard_id: r.dashboard_id,
        title: r.title,
        dataset_filename: r.dataset_filename,
        task_description: r.task_description,
        summary: r.summary,
        records: String(r.records),
        columns: String(r.columns),
        created_at: r.created_at,
        is_demo: false,
      }));
      setReports(mapped);
    } catch (err) {
      setReportsError(err.message);
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleDeleteDashboard = async (dashboardId) => {
    try {
      const res = await fetch(`/api/dashboards/${dashboardId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete dashboard');
      setGeneratedDashboards(prev => prev.filter(d => d.id !== dashboardId));
    } catch (err) {
      setDashboardsError(err.message);
    }
  };

  const handleDashboardGenerated = (dashboardData) => {
    setGeneratedDashboards(prev => [{
      ...dashboardData,
      description: dashboardData.description || 'AI Generated Dashboard',
      records: String(dashboardData.records || '0'),
      cols: String(dashboardData.cols || '0'),
      created_at: new Date().toISOString(),
      is_demo: false,
    }, ...prev]);
    // A report is auto-generated server-side with the dashboard — refresh it.
    fetchReports();
    setSelectedDashboard(dashboardData.id);
    setCurrentView('dashboard_detail');
  };

  const getPageTitle = () => {
    switch (currentView) {
      case 'home': return 'Home';
      case 'new_task': return 'New Task';
      case 'dashboards': return 'Dashboards';
      case 'dashboard_detail': return 'Dashboard Detail';
      case 'task_history': return 'Task History';
      case 'reports': return 'Reports';
      case 'settings': return 'Settings';
      default: return 'AutoPilot AI';
    }
  };

  const dummySearchData = [
    { type: 'Task', name: 'Q3 Customer Churn Analysis', action: () => handleNavigate('task_history') },
    { type: 'Report', name: 'Financial Overview', action: () => handleViewReport('report_1') },
    { type: 'Dashboard', name: 'Operations Dashboard', action: () => handleNavigate('dashboards') },
    { type: 'Feature', name: 'New Automation Task', action: () => handleNavigate('new_task') },
  ];

  const filteredSearch = dummySearchData.filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.type.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className={`flex h-screen bg-background font-sans text-foreground overflow-hidden ${theme === 'dark' ? 'dark' : ''}`}>
      
      <Sidebar 
        currentView={currentView} 
        setCurrentView={handleNavigate} 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen} 
      />
      
      <main className="flex-1 flex flex-col h-full relative z-10 overflow-hidden">
        <header ref={headerRef} className="h-16 border-b border-border bg-tint-blue flex items-center justify-between px-4 md:px-8 shrink-0 relative z-30 shadow-[0_1px_3px_rgba(121,86,232,0.05)]">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden p-2 -ml-2 text-muted-foreground hover:text-primary transition-colors"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h2 className="text-sm font-bold text-foreground tracking-wide uppercase truncate">{getPageTitle()}</h2>
          </div>

          <div className="flex items-center gap-2 md:gap-6">
             
             {/* Desktop Search */}
             <div className="relative hidden md:block">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
               <input 
                 type="text" 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 onFocus={() => setActiveDropdown('search')}
                 placeholder="Search datasets, tasks..." 
                 aria-label="Search"
                 className="w-64 pl-9 pr-8 py-1.5 bg-surface border border-border rounded-full text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all shadow-sm"
               />
               {searchQuery && (
                 <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setSearchQuery('')}>
                   <X size={12} />
                 </button>
               )}
               {activeDropdown === 'search' && (
                 <div className="absolute top-full mt-2 left-0 w-full bg-card border border-border rounded-xl shadow-lg py-2 z-50">
                   {filteredSearch.length > 0 ? (
                     filteredSearch.map((res, i) => (
                       <div key={i} onClick={() => {res.action(); setActiveDropdown(null); setSearchQuery('');}} className="px-4 py-2 hover:bg-surface cursor-pointer text-sm">
                         <p className="font-bold text-foreground">{res.name}</p>
                         <p className="text-[10px] text-muted-foreground uppercase">{res.type}</p>
                       </div>
                     ))
                   ) : (
                     <div className="px-4 py-3 text-sm text-muted-foreground text-center">No results found</div>
                   )}
                 </div>
               )}
             </div>

             {/* Mobile Search Icon */}
             <button 
               className="md:hidden p-2 text-muted-foreground hover:text-primary"
               onClick={() => setActiveDropdown(activeDropdown === 'search' ? null : 'search')}
               aria-label="Search"
             >
               <Search size={18} />
             </button>

             {/* Mobile Search Dropdown */}
             {activeDropdown === 'search' && (
               <div className="md:hidden absolute top-full left-0 w-full bg-card border-b border-border shadow-lg p-4 z-50 animate-in slide-in-from-top-2">
                 <div className="relative">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                   <input 
                     autoFocus
                     type="text" 
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     placeholder="Search..." 
                     className="w-full pl-9 pr-8 py-2 bg-surface border border-border rounded-full text-sm text-foreground focus:outline-none focus:border-primary transition-all"
                   />
                 </div>
                 <div className="mt-2 max-h-[60vh] overflow-y-auto">
                   {filteredSearch.length > 0 ? (
                     filteredSearch.map((res, i) => (
                       <div key={i} onClick={() => {res.action(); setActiveDropdown(null); setSearchQuery('');}} className="px-2 py-3 border-b border-border/50 last:border-0 cursor-pointer">
                         <p className="text-sm font-bold text-foreground">{res.name}</p>
                         <p className="text-[10px] text-muted-foreground uppercase">{res.type}</p>
                       </div>
                     ))
                   ) : (
                     <div className="py-4 text-sm text-muted-foreground text-center">No results found</div>
                   )}
                 </div>
               </div>
             )}
             
             {/* Theme Toggle */}
             <button 
               onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
               className="p-2 text-muted-foreground hover:text-primary transition-colors"
               aria-label="Toggle theme"
             >
               {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
             </button>
             
             {/* Notification Bell */}
             <div className="relative">
               <button 
                 onClick={() => setActiveDropdown(activeDropdown === 'notif' ? null : 'notif')}
                 className="p-2 text-muted-foreground hover:text-primary transition-colors relative"
                 aria-label="Notifications"
               >
                 <Bell size={18} />
                 {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full border border-card"></span>}
               </button>
               {activeDropdown === 'notif' && (
                 <div className="absolute top-full mt-2 right-0 w-72 bg-card border border-border rounded-xl shadow-lg overflow-hidden z-50">
                   <div className="p-3 border-b border-border flex items-center justify-between bg-surface/50">
                     <span className="text-xs font-bold text-foreground uppercase tracking-wider">Notifications</span>
                     {unreadCount > 0 && (
                       <button onClick={() => setNotifications(notifications.map(n => ({...n, read: true})))} className="text-[10px] text-primary hover:underline">Mark all read</button>
                     )}
                   </div>
                   <div className="max-h-[300px] overflow-y-auto">
                     {notifications.map(n => (
                       <div key={n.id} className={`p-3 border-b border-border/50 hover:bg-surface transition-colors cursor-pointer ${!n.read ? 'bg-primary-light/10' : ''}`}>
                         <div className="flex justify-between items-start mb-1">
                           <p className={`text-xs font-bold ${!n.read ? 'text-foreground' : 'text-foreground-secondary'}`}>{n.title}</p>
                           <span className="text-[9px] text-muted-foreground">{n.time}</span>
                         </div>
                         <p className="text-[11px] text-muted-foreground leading-tight">{n.desc}</p>
                       </div>
                     ))}
                   </div>
                 </div>
               )}
             </div>
             
             {/* Profile Menu */}
             <div className="relative">
               <div 
                 onClick={() => setActiveDropdown(activeDropdown === 'profile' ? null : 'profile')}
                 className="flex items-center gap-2 pl-2 md:pl-4 md:border-l border-border cursor-pointer group"
                 aria-label="Open profile menu"
               >
                 <div className="w-8 h-8 rounded-full gradient-brand text-white flex items-center justify-center text-xs font-bold shadow-md group-hover:shadow-lg transition-all shrink-0">
                   MC
                 </div>
                 <div className="hidden md:block">
                   <p className="text-[11px] font-bold text-foreground leading-none">Mahesh C.</p>
                   <p className="text-[9px] text-muted-foreground mt-0.5">Admin</p>
                 </div>
               </div>
               
               {activeDropdown === 'profile' && (
                 <div className="absolute top-full mt-2 right-0 w-48 bg-card border border-border rounded-xl shadow-lg py-1 z-50">
                   <div className="px-4 py-2 border-b border-border md:hidden">
                     <p className="text-sm font-bold text-foreground">Mahesh C.</p>
                     <p className="text-[10px] text-muted-foreground">Admin</p>
                   </div>
                   <button onClick={() => {setActiveDropdown(null); handleNavigate('settings');}} className="w-full px-4 py-2 text-left text-sm text-foreground hover:bg-surface flex items-center gap-2 transition-colors">
                     <User size={14} className="text-muted-foreground" /> Profile
                   </button>
                   <button onClick={() => {setActiveDropdown(null); handleNavigate('settings');}} className="w-full px-4 py-2 text-left text-sm text-foreground hover:bg-surface flex items-center gap-2 transition-colors">
                     <SettingsIcon size={14} className="text-muted-foreground" /> Account Settings
                   </button>
                   <div className="border-t border-border my-1"></div>
                   <button onClick={() => setActiveDropdown(null)} className="w-full px-4 py-2 text-left text-sm text-destructive hover:bg-destructive/10 flex items-center gap-2 transition-colors">
                     <LogOut size={14} /> Sign Out
                   </button>
                 </div>
               )}
             </div>

          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {currentView === 'home' && <MainDashboard onNavigate={handleNavigate} />}
          {currentView === 'new_task' && <NewTask onDashboardGenerated={handleDashboardGenerated} />}
          {currentView === 'dashboards' && <Dashboards onSelect={handleViewDashboard} onViewReport={handleViewReport} onDelete={handleDeleteDashboard} generatedDashboards={generatedDashboards} loading={dashboardsLoading} error={dashboardsError} />}
          {currentView === 'dashboard_detail' && <DashboardDetail id={selectedDashboard} onBack={() => setCurrentView('dashboards')} onViewReport={handleViewReport} generatedDashboards={generatedDashboards} />}
          {currentView === 'task_history' && <TaskHistory onViewDashboard={handleViewDashboard} onViewReport={handleViewReport} />}
          {currentView === 'reports' && <Reports initialReportId={selectedReport} reports={reports} loading={reportsLoading} error={reportsError} />}
          {currentView === 'settings' && <Settings theme={theme} setTheme={setTheme} />}
        </div>
      </main>
    </div>
  );
}
