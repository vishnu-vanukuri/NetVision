import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Play, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { TcpUdpResult } from '../../types';

type ScenarioId = 'web_browsing' | 'file_transfer' | 'video_streaming' | 'online_gaming';

const SCENARIOS: Array<{ id: ScenarioId; title: string; rec: 'TCP' | 'UDP'; desc: string }> = [
  { id: 'web_browsing', title: 'Web Browsing (HTTPS)', rec: 'TCP', desc: 'Missing HTML/JS bytes break the page.' },
  { id: 'file_transfer', title: 'File Transfer (SFTP)', rec: 'TCP', desc: '100% file integrity is mandatory.' },
  { id: 'video_streaming', title: 'Live Video Stream', rec: 'UDP', desc: 'Smooth live frames beat old retries.' },
  { id: 'online_gaming', title: 'Online Gaming', rec: 'UDP', desc: 'Ultra-low latency player state updates.' },
];

export const TcpUdpSimulator: React.FC = () => {
  const { markModuleCompleted } = useApp();
  const [protocol, setProtocol] = useState<'TCP' | 'UDP'>('TCP');
  const [scenario, setScenario] = useState<ScenarioId>('web_browsing');
  const [packetCount, setPacketCount] = useState(5);
  const [dropRate, setDropRate] = useState(25);
  const [result, setResult] = useState<TcpUdpResult | null>(null);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const runSimulation = async (proto = protocol, scen = scenario) => {
    setErrorMsg('');
    try {
      const res = await api.simulateTcpUdp({
        protocol: proto,
        scenario: scen,
        packet_count: packetCount,
        drop_rate_percent: dropRate,
      });
      setResult(res);
      setVisibleSteps(1);
      setAnimating(true);
      markModuleCompleted('tcp-udp');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach simulation API');
    }
  };

  useEffect(() => {
    void runSimulation('TCP', 'web_browsing');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!animating || !result) return;
    if (visibleSteps >= result.events.length) {
      setAnimating(false);
      return;
    }
    const timer = setTimeout(() => {
      setVisibleSteps((v) => v + 1);
    }, 360);
    return () => clearTimeout(timer);
  }, [animating, visibleSteps, result]);

  const handleReset = () => {
    setProtocol('TCP');
    setScenario('web_browsing');
    setPacketCount(5);
    setDropRate(25);
    void runSimulation('TCP', 'web_browsing');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Module 3: TCP vs UDP Packet Transmission Simulator
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            See how TCP guarantees delivery with handshakes, ACKs & retransmissions, while UDP prioritizes raw speed.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Simulation
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/15 px-4 py-2.5 text-xs font-medium text-rose-400">{errorMsg}</div>
      )}

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">1. Choose Protocol</div>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setProtocol('TCP')}
              className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                protocol === 'TCP'
                  ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
              <span className="mt-1.5 text-sm font-bold">TCP</span>
              <span className="text-[11px] text-slate-500">Reliable, Ordered</span>
            </button>
            <button
              type="button"
              onClick={() => setProtocol('UDP')}
              className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                protocol === 'UDP'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <Zap className="h-5 w-5" />
              <span className="mt-1.5 text-sm font-bold">UDP</span>
              <span className="text-[11px] text-slate-500">Fast, Connectionless</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">2. Real-World Scenario</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setScenario(s.id);
                  setProtocol(s.rec);
                }}
                className={`rounded-xl border p-2 text-left text-xs transition ${
                  scenario === s.id
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                <div className="font-bold text-slate-900 dark:text-white">{s.title}</div>
                <div className="text-[10px] text-slate-500">Best fit: {s.rec}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">3. Network Conditions</div>
          <div className="mt-3 space-y-3">
            <div>
              <div className="flex justify-between text-xs">
                <span>Packets: {packetCount}</span>
                <span>Simulated Loss: {dropRate}%</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={packetCount}
                  onChange={(e) => setPacketCount(Number(e.target.value))}
                  className="accent-cyan-500"
                />
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={5}
                  value={dropRate}
                  onChange={(e) => setDropRate(Number(e.target.value))}
                  className="accent-amber-500"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => void runSimulation()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <Play className="h-3.5 w-3.5" /> Run {protocol} Simulation
            </button>
          </div>
        </div>
      </div>

      {/* Results & Animated Packet Timeline */}
      {result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 text-xs font-bold text-cyan-600 dark:text-cyan-400">
                  {result.summary.protocol} • {result.summary.scenario.label}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  Header: {result.summary.overhead_bytes} bytes
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Delivery Rate</div>
                  <div className="text-xl font-bold text-emerald-500">{result.summary.delivery_rate_pct}%</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Total Time</div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white">{result.summary.total_time_ms} ms</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Retransmissions</div>
                  <div className="text-xl font-bold text-amber-500">{result.summary.retransmissions}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Unrecovered Drops</div>
                  <div className="text-xl font-bold text-rose-500">{result.summary.packets_lost}</div>
                </div>
              </div>

              <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                {result.summary.takeaway}
              </p>
            </div>

            {/* Quick Comparison Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">TCP vs UDP Key Differences</h3>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                  <span className="text-slate-500">Connection Setup</span>
                  <span className="font-semibold">TCP: 3-Way Handshake | UDP: None</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                  <span className="text-slate-500">Reliability & ACKs</span>
                  <span className="font-semibold">TCP: Guaranteed | UDP: Best Effort</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                  <span className="text-slate-500">Speed & Overhead</span>
                  <span className="font-semibold">TCP: 20B Header | UDP: 8B Header</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Common Apps</span>
                  <span className="font-semibold">HTTP/FTP/SSH vs Video/Gaming/DNS</span>
                </div>
              </div>
            </div>
          </div>

          {/* Animated Packet Flow */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-sm font-bold text-slate-900 dark:text-white">Live Packet Sequence Diagram</div>
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="rounded bg-cyan-500/15 px-2 py-1 text-cyan-600 dark:text-cyan-300">Client</span>
                <span className="text-slate-400">⇄</span>
                <span className="rounded bg-violet-500/15 px-2 py-1 text-violet-600 dark:text-violet-300">
                  Server (:{result.summary.scenario.port})
                </span>
              </div>
            </div>

            <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
              {result.events.slice(0, visibleSteps).map((ev) => {
                const isClientToServer = ev.direction === 'client->server';
                const badgeStyle =
                  ev.status === 'dropped'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                    : ev.status === 'retransmitted'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                    : ev.status === 'ack'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                    : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-500';
                return (
                  <div
                    key={ev.step}
                    className={`rounded-xl border p-3 text-xs transition-all ${badgeStyle}`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-2">
                        <span className="rounded bg-slate-900/20 px-1.5 py-0.5 text-[10px]">#{ev.step}</span>
                        {isClientToServer ? (
                          <ArrowRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowLeft className="h-3.5 w-3.5" />
                        )}
                        <span className="font-mono">{ev.label}</span>
                      </span>
                      <span className="font-mono text-[11px]">{ev.latency_ms} ms</span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{ev.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
