import React from 'react';
import { Home, Plus, LayoutDashboard, History, FileText, Settings, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';

const navItems = [
  { id: 'home', label: 'Home', icon: Home, iconColor: 'text-indigo-400' },
  { id: 'new_task', label: 'New Task', icon: Plus, badge: 'Agent', iconColor: 'text-purple-400' },
  { id: 'dashboards', label: 'Dashboards', icon: LayoutDashboard, badge: 'New', iconColor: 'text-cyan-400' },
  { id: 'task_history', label: 'Task History', icon: History, iconColor: 'text-slate-400' },
  { id: 'reports', label: 'Reports', icon: FileText, iconColor: 'text-green-400' },
  { id: 'settings', label: 'Settings', icon: Settings, iconColor: 'text-slate-400' },
];

export default function Sidebar({ currentView, setCurrentView, isOpen, setIsOpen }) {
  const handleNavClick = (id) => {
    setCurrentView(id);
    if (setIsOpen) setIsOpen(false); // Close on mobile click
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm" 
          onClick={() => setIsOpen(false)}
          aria-label="Close navigation menu"
        />
      )}

      {/* Sidebar Container */}
      <div 
        className={clsx(
          "fixed md:static inset-y-0 left-0 w-[230px] bg-sidebar border-r flex flex-col h-full shrink-0 z-50 transition-transform duration-300",
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div 
          className="p-5 flex items-center gap-2.5 border-b border-border/50 cursor-pointer hover:bg-surface transition-colors"
          onClick={() => handleNavClick('home')}
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-primary to-purple-500 flex items-center justify-center shadow-md shadow-primary/20 shrink-0">
            <Sparkles className="text-white" size={14} />
          </div>
          <div className="overflow-hidden">
            <h2 className="text-sm font-bold text-foreground truncate">AutoPilot AI</h2>
            <p className="text-[10px] text-muted-foreground truncate font-medium">Multi-Agent Analytics</p>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto py-5">
          <div className="px-5 mb-2">
            <p className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">Platform Navigation</p>
          </div>
          <nav className="space-y-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id || (item.id === 'dashboards' && currentView === 'dashboard_detail');
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  aria-label={item.label}
                  className={clsx(
                    "w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-all relative group",
                    isActive 
                      ? 'bg-gradient-to-r from-primary/10 to-purple-500/10 text-foreground shadow-[inset_2px_0_0_0_#6366F1]' 
                      : 'text-foreground-secondary hover:text-foreground hover:bg-surface hover:shadow-sm'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon size={16} className={clsx(
                      "transition-colors",
                      isActive ? item.iconColor : 'text-muted-foreground group-hover:text-foreground-secondary'
                    )} />
                    {item.label}
                  </div>
                  {item.badge && (
                    <span className={clsx(
                      "text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider",
                      isActive ? "bg-primary/20 text-primary" : "bg-border text-muted-foreground"
                    )}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-border/50 bg-background/50">
          <div className="bg-card border border-primary/20 rounded-lg p-3 shadow-[0_0_15px_rgba(99,102,241,0.1)]">
            <h4 className="text-[11px] font-bold text-foreground mb-1 flex items-center gap-1">
              <Sparkles size={10} className="text-primary" /> Phase 1 + Preview
            </h4>
            <p className="text-[10px] text-muted-foreground leading-tight">
              UI Responsive • Multi-Theme<br/>
              Default • Dashboard Preview Ready
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
