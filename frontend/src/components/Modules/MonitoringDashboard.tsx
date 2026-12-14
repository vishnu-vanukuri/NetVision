import React, { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUp, Pause, Play, RefreshCw, Wifi } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { MonitoringResponse } from '../../types';

export const MonitoringDashboard: React.FC = () => {
  const { markModuleCompleted } = useApp();
  const [data, setData] = useState<MonitoringResponse | null>(null);
  const [live, setLive] = useState(true);

  const fetchMetrics = useCallback(() => {
    api
      .getMonitoringMetrics(16)
      .then((res) => {
        setData(res);
        markModuleCompleted('monitoring');
      })
      .catch(() => {});
  }, [markModuleCompleted]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(fetchMetrics, 2500);
    return () => clearInterval(id);
  }, [live, fetchMetrics]);

  const switchMode = async (mode: 'normal' | 'heavy_load' | 'packet_loss') => {
    await api.setMonitoringMode(mode);
    fetchMetrics();
  };

  const curr = data?.current;
  const statusColor =
    curr?.connection_status === 'Healthy'
      ? 'bg-emerald-500/15 text-emerald-500'
      : curr?.connection_status === 'Congested'
      ? 'bg-amber-500/15 text-amber-500'
      : 'bg-rose-500/15 text-rose-500';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Module 5: Network Monitoring Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time simulated upload/download throughput, bandwidth utilization, packet stats, latency & packet loss.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void switchMode('normal')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              data?.mode === 'normal'
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            Normal Traffic
          </button>
          <button
            type="button"
            onClick={() => void switchMode('heavy_load')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              data?.mode === 'heavy_load'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            Simulate Congestion
          </button>
          <button
            type="button"
            onClick={() => void switchMode('packet_loss')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              data?.mode === 'packet_loss'
                ? 'bg-rose-500 text-white'
                : 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            Simulate Packet Loss
          </button>
          <button
            type="button"
            onClick={() => setLive((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-slate-700"
          >
            {live ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {live ? 'Pause Live' : 'Resume Live'}
          </button>
          <button
            type="button"
            onClick={() => void switchMode('normal')}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            title="Reset profile"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Download Speed</span>
            <ArrowDown className="h-4 w-4 text-cyan-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {curr ? `${curr.download_mbps} Mbps` : '--'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Upload Speed</span>
            <ArrowUp className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {curr ? `${curr.upload_mbps} Mbps` : '--'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Bandwidth Utilization</span>
            <Activity className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {curr ? `${curr.bandwidth_utilization_pct}%` : '--'}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{ width: `${curr?.bandwidth_utilization_pct || 0}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Latency / Jitter</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {curr ? `${curr.latency_ms} ms` : '--'}
          </div>
          <div className="mt-1 text-xs text-slate-400">Jitter: {curr ? `${curr.jitter_ms} ms` : '--'}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Connection Status</span>
            <Wifi className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className={`rounded-lg px-2.5 py-1 text-sm font-bold ${statusColor}`}>
              {curr?.connection_status || '--'}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-400">
            Packet Loss: <span className="font-semibold text-rose-400">{curr?.packet_loss_pct ?? 0}%</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Upload & Download Throughput (Mbps)</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.series || []}>
                <defs>
                  <linearGradient id="dlMon" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ulMon" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="timestamp" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="download_mbps" name="Download (Mbps)" stroke="#06b6d4" fill="url(#dlMon)" strokeWidth={2} />
                <Area type="monotone" dataKey="upload_mbps" name="Upload (Mbps)" stroke="#8b5cf6" fill="url(#ulMon)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Latency (ms) & Packet Loss (%)</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.series || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="timestamp" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 10, fontSize: 12 }} />
                <Line type="monotone" dataKey="latency_ms" name="Latency (ms)" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="packet_loss_pct" name="Packet Loss (%)" stroke="#f43f5e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Packet Stats + Interfaces + Protocol Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Packet Transmission Statistics</h3>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.series.slice(-7) || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 10 }} stroke="#64748b" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="packets_rx" name="Packets RX" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="packets_tx" name="Packets TX" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {curr && (
            <div className="mt-3 flex justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
              <span>RX: <strong>{curr.packets_rx.toLocaleString()}/s</strong></span>
              <span>TX: <strong>{curr.packets_tx.toLocaleString()}/s</strong></span>
              <span className="text-rose-500">Dropped: <strong>{curr.packets_dropped}/s</strong></span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Network Interfaces & Protocol Mix</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 dark:border-slate-800">
                  <th className="py-2">Interface</th>
                  <th className="py-2">IP Address</th>
                  <th className="py-2">Link Speed</th>
                  <th className="py-2">RX / TX</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.interfaces || []).map((iface) => (
                  <tr key={iface.name} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="py-2.5 font-semibold">{iface.name}</td>
                    <td className="py-2.5 font-mono text-cyan-500">{iface.ip}</td>
                    <td className="py-2.5 text-slate-500">{iface.speed}</td>
                    <td className="py-2.5 font-mono">
                      {iface.rx_mbps} / {iface.tx_mbps} Mbps
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          iface.status === 'UP'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-amber-500/15 text-amber-500'
                        }`}
                      >
                        {iface.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(data?.protocol_mix || []).map((pm) => (
              <div key={pm.protocol} className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                <div className="text-slate-500">{pm.protocol}</div>
                <div className="mt-1 font-bold text-slate-900 dark:text-white">
                  {pm.share_pct}% <span className="font-mono text-[11px] text-cyan-500">({pm.mbps} Mbps)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
