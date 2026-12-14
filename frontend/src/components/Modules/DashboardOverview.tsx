import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  Network,
  RotateCcw,
  ServerCog,
  ShieldCheck,
  Terminal,
  Trash2,
  Wifi,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api/client';
import { LEARNING_MODULES, useApp } from '../../context/AppContext';
import type { MonitoringResponse, ModuleId, SimulationHistoryItem } from '../../types';

const MODULE_CARDS: Array<{
  id: ModuleId;
  num: string;
  title: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}> = [
  { id: 'topology', num: 'Module 1', title: 'Network Topology Simulator', desc: 'Connect PCs, switches, routers & servers and animate packet delivery.', icon: Network, accent: 'from-cyan-500 to-blue-600' },
  { id: 'osi', num: 'Module 2', title: 'OSI Model Visualization', desc: 'Explore all 7 layers, PDUs, real-world examples, and encapsulation.', icon: Layers, accent: 'from-indigo-500 to-purple-600' },
  { id: 'tcp-udp', num: 'Module 3', title: 'TCP vs UDP Simulator', desc: 'Compare reliable handshakes & retries against fast UDP streams.', icon: Wifi, accent: 'from-emerald-500 to-teal-600' },
  { id: 'subnetting', num: 'Module 4', title: 'IP & Subnetting Lab', desc: 'Compute CIDR masks, host ranges, binary bits, and practice challenges.', icon: ServerCog, accent: 'from-amber-500 to-orange-600' },
  { id: 'monitoring', num: 'Module 5', title: 'Network Monitoring', desc: 'Track upload/download speeds, bandwidth, latency, and packet loss.', icon: Activity, accent: 'from-sky-500 to-cyan-600' },
  { id: 'dns-dhcp', num: 'Module 6', title: 'DNS & DHCP Simulation', desc: 'Trace hierarchical DNS lookups and the 4-step DHCP DORA lease.', icon: Globe, accent: 'from-violet-500 to-fuchsia-600' },
  { id: 'security', num: 'Module 7', title: 'Network Security', desc: 'Test firewall packet filtering rules, TLS/HTTPS, VPN & auth.', icon: ShieldCheck, accent: 'from-rose-500 to-red-600' },
  { id: 'lab', num: 'Module 8', title: 'Practical Networking Lab', desc: 'Run Ping, Traceroute, DNS lookup, TCP handshake & routing demos.', icon: Terminal, accent: 'from-slate-600 to-slate-800' },
];

export const DashboardOverview: React.FC = () => {
  const { setActiveModule, prefs, resetProgress } = useApp();
  const [metrics, setMetrics] = useState<MonitoringResponse | null>(null);
  const [history, setHistory] = useState<SimulationHistoryItem[]>([]);

  const loadOverviewData = () => {
    api.getMonitoringMetrics(12).then(setMetrics).catch(() => {});
    api.getHistory(8).then((res) => setHistory(res.history)).catch(() => {});
  };

  useEffect(() => {
    loadOverviewData();
  }, []);

  const handleClearHistory = async () => {
    await api.clearHistory();
    setHistory([]);
  };

  const completedCount = prefs.completed_modules.length;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950 p-6 text-white shadow-lg dark:border-slate-800">
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-400/30">
              Interactive Computer Networking Platform
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome to NetVision Simulator & Monitor
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Master how packets travel across topologies, how the 7 OSI layers encapsulate data, why TCP differs from UDP,
              and how DNS, DHCP, subnets, and firewalls keep the internet running.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setActiveModule('topology')}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:bg-cyan-400"
            >
              Launch Topology Lab
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('learning')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              <Award className="h-4 w-4 text-amber-400" />
              Take Quiz
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Simulated Download / Upload</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {metrics ? `${metrics.current.download_mbps} Mbps` : '--'}
            </span>
            <span className="text-xs font-semibold text-emerald-500">
              ↑ {metrics ? `${metrics.current.upload_mbps} Mbps` : '--'}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Status: <span className="font-semibold text-cyan-500">{metrics?.current.connection_status ?? 'Loading'}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Latency & Packet Loss</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {metrics ? `${metrics.current.latency_ms} ms` : '--'}
            </span>
            <span className="text-xs font-semibold text-amber-500">
              {metrics ? `${metrics.current.packet_loss_pct}% loss` : ''}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Bandwidth utilization: {metrics ? `${metrics.current.bandwidth_utilization_pct}%` : '--'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Modules Completed</span>
            <button
              type="button"
              onClick={() => void resetProgress()}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-500"
              title="Reset progress"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {completedCount} / {LEARNING_MODULES.length}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-cyan-500"
              style={{ width: `${Math.round((completedCount / LEARNING_MODULES.length) * 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Best Quiz Score</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{prefs.quiz_best_score}%</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">({prefs.quiz_attempts} attempts)</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('learning')}
            className="mt-1 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
          >
            Open Quizzes & Interview Prep →
          </button>
        </div>
      </div>

      {/* 8 Interactive Modules Grid */}
      <div>
        <h2 className="mb-3 text-lg font-bold text-slate-900 dark:text-white">Interactive Learning Modules</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULE_CARDS.map((card) => {
            const Icon = card.icon;
            const done = prefs.completed_modules.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveModule(card.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500/40"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                      {done && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                      {card.num}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900 group-hover:text-cyan-600 dark:text-white dark:group-hover:text-cyan-400">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{card.desc}</p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                  Open Module <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Mini Traffic Chart + SQLite Simulation History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Network Traffic Preview</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Simulated Download vs Upload throughput (Mbps)</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('monitoring')}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Full Monitor
            </button>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics?.series || []}>
                <defs>
                  <linearGradient id="dlOverview" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ulOverview" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="timestamp" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area type="monotone" dataKey="download_mbps" name="Download (Mbps)" stroke="#06b6d4" fill="url(#dlOverview)" strokeWidth={2} />
                <Area type="monotone" dataKey="upload_mbps" name="Upload (Mbps)" stroke="#8b5cf6" fill="url(#ulOverview)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Activity (SQLite)</h3>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {history.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No simulations logged yet. Run any simulator or lab command to record history.
              </p>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="uppercase tracking-wide text-cyan-600 dark:text-cyan-400">{item.module}</span>
                    <span className="text-[10px] text-slate-400">{item.created_at}</span>
                  </div>
                  <div className="mt-1 text-slate-700 dark:text-slate-200">{item.summary}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
