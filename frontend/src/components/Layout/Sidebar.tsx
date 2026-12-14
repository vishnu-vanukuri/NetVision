import React from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Globe,
  Layers,
  LayoutDashboard,
  Network,
  ServerCog,
  ShieldCheck,
  Terminal,
  Wifi,
  X,
} from 'lucide-react';
import { LEARNING_MODULES, useApp } from '../../context/AppContext';
import type { ModuleId } from '../../types';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: ModuleId; label: string; badge?: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'topology', label: 'Topology Simulator', badge: 'M1', icon: Network },
  { id: 'osi', label: 'OSI 7-Layer Model', badge: 'M2', icon: Layers },
  { id: 'tcp-udp', label: 'TCP vs UDP', badge: 'M3', icon: Wifi },
  { id: 'subnetting', label: 'IP & Subnetting', badge: 'M4', icon: ServerCog },
  { id: 'monitoring', label: 'Network Monitor', badge: 'M5', icon: Activity },
  { id: 'dns-dhcp', label: 'DNS & DHCP', badge: 'M6', icon: Globe },
  { id: 'security', label: 'Network Security', badge: 'M7', icon: ShieldCheck },
  { id: 'lab', label: 'Practical Lab', badge: 'M8', icon: Terminal },
  { id: 'learning', label: 'Quiz & Interview Q&A', icon: Award },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeModule, setActiveModule, prefs } = useApp();
  const completedCount = prefs.completed_modules.length;
  const progressPct = Math.round((completedCount / LEARNING_MODULES.length) * 100);

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20">
              <Network className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                NetVision
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Network Simulator Lab
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            const isDone = prefs.completed_modules.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-600 ring-1 ring-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-400'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-500' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                  {item.badge && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                        isActive
                          ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="rounded-xl bg-slate-100 p-3.5 dark:bg-slate-800/70">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Learning Progress</span>
              <span className="text-cyan-600 dark:text-cyan-400">{progressPct}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                {completedCount}/{LEARNING_MODULES.length} modules explored
              </span>
              <span>Best Quiz: {prefs.quiz_best_score}%</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
