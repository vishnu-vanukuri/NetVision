import React, { useEffect, useState } from 'react';
import { Lock, Play, Plus, RotateCcw, ShieldAlert, ShieldCheck, Trash2, Unlock } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { FirewallRule } from '../../types';

export const NetworkSecurityLab: React.FC = () => {
  const { markModuleCompleted } = useApp();
  const [rules, setRules] = useState<FirewallRule[]>([]);
  const [concepts, setConcepts] = useState<{
    pillars: Array<{ id: string; title: string; summary: string; key_points: string[] }>;
    comparisons: Array<{
      scenario: string;
      insecure: { protocol: string; payload: string; risk: string };
      secure: { protocol: string; payload: string; benefit: string };
    }>;
  } | null>(null);

  // Packet filter test
  const [srcIp, setSrcIp] = useState('192.168.1.50');
  const [dstIp, setDstIp] = useState('10.0.0.50');
  const [protocol, setProtocol] = useState<'TCP' | 'UDP' | 'ICMP'>('TCP');
  const [port, setPort] = useState(443);
  const [testResult, setTestResult] = useState<{
    decision: 'ALLOW' | 'DENY';
    reason: string;
    evaluation_trace: Array<{ rule_id: number; priority: number; name: string; result: string }>;
  } | null>(null);

  // New rule form
  const [ruleName, setRuleName] = useState('Allow Custom App');
  const [rulePriority, setRulePriority] = useState(25);
  const [ruleAction, setRuleAction] = useState<'ALLOW' | 'DENY'>('ALLOW');
  const [ruleProto, setRuleProto] = useState<'TCP' | 'UDP' | 'ICMP' | 'ANY'>('TCP');
  const [ruleSrc, setRuleSrc] = useState('ANY');
  const [rulePort, setRulePort] = useState('8080');
  const [errorMsg, setErrorMsg] = useState('');

  const loadAll = () => {
    api.getFirewallRules().then((r) => setRules(r.rules)).catch(() => {});
    api.getSecurityConcepts().then(setConcepts).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleTestPacket = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg('');
    try {
      const res = await api.testFirewallPacket({
        source_ip: srcIp,
        dest_ip: dstIp,
        protocol,
        dest_port: port,
      });
      setTestResult(res);
      markModuleCompleted('security');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Security API');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createFirewallRule({
      priority: rulePriority,
      name: ruleName,
      action: ruleAction,
      protocol: ruleProto,
      source_ip: ruleSrc,
      dest_port: rulePort,
      description: 'Custom student rule',
    });
    loadAll();
  };

  const handleToggleRule = async (id: number) => {
    await api.toggleFirewallRule(id);
    loadAll();
  };

  const handleDeleteRule = async (id: number) => {
    await api.deleteFirewallRule(id);
    loadAll();
  };

  const handleResetRules = async () => {
    const res = await api.resetFirewallRules();
    setRules(res.rules);
    setTestResult(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Module 7: Network Security, Firewalls & Encryption
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Configure firewall ACL rules, test simulated packets top-down, and inspect secure vs insecure protocols.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetRules}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Firewall Rules
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/15 px-4 py-2.5 text-xs font-medium text-rose-400">{errorMsg}</div>
      )}

      {/* Firewall Rules + Packet Tester */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Simulated Firewall ACL Rules (Top-Down)</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 dark:border-slate-800">
                  <th className="py-2">Pri</th>
                  <th className="py-2">Rule Name</th>
                  <th className="py-2">Action</th>
                  <th className="py-2">Proto</th>
                  <th className="py-2">Src IP</th>
                  <th className="py-2">Port</th>
                  <th className="py-2 text-right">Controls</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr
                    key={r.id}
                    className={`border-b border-slate-100 dark:border-slate-800/60 ${!r.enabled ? 'opacity-45' : ''}`}
                  >
                    <td className="py-2 font-mono">{r.priority}</td>
                    <td className="py-2 font-semibold">{r.name}</td>
                    <td className="py-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          r.action === 'ALLOW'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {r.action}
                      </span>
                    </td>
                    <td className="py-2 font-mono">{r.protocol}</td>
                    <td className="py-2 font-mono">{r.source_ip}</td>
                    <td className="py-2 font-mono">{r.dest_port}</td>
                    <td className="py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleToggleRule(r.id)}
                          className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold hover:bg-slate-200 dark:bg-slate-800"
                        >
                          {r.enabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRule(r.id)}
                          className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                          title="Delete rule"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleCreateRule} className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-6">
            <input
              type="number"
              value={rulePriority}
              onChange={(e) => setRulePriority(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              placeholder="Pri"
            />
            <input
              type="text"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              placeholder="Rule Name"
            />
            <select
              value={ruleAction}
              onChange={(e) => setRuleAction(e.target.value as 'ALLOW' | 'DENY')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALLOW">ALLOW</option>
              <option value="DENY">DENY</option>
            </select>
            <select
              value={ruleProto}
              onChange={(e) => setRuleProto(e.target.value as 'TCP' | 'UDP' | 'ICMP' | 'ANY')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="TCP">TCP</option>
              <option value="UDP">UDP</option>
              <option value="ICMP">ICMP</option>
              <option value="ANY">ANY</option>
            </select>
            <input
              type="text"
              value={rulePort}
              onChange={(e) => setRulePort(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              placeholder="Port"
            />
            <input
              type="text"
              value={ruleSrc}
              onChange={(e) => setRuleSrc(e.target.value)}
              className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 sm:col-span-3"
              placeholder="Source IP or CIDR (e.g. ANY or 192.168.1.0/24)"
            />
            <button
              type="submit"
              className="col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-700 sm:col-span-3"
            >
              <Plus className="h-3.5 w-3.5" /> Add Firewall Rule
            </button>
          </form>
        </div>

        {/* Packet Filter Simulator */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Test Packet Against Firewall</h2>
          <form onSubmit={handleTestPacket} className="mt-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-500">Source IP</label>
                <input
                  type="text"
                  value={srcIp}
                  onChange={(e) => setSrcIp(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Destination IP</label>
                <input
                  type="text"
                  value={dstIp}
                  onChange={(e) => setDstIp(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-500">Protocol</label>
                <select
                  value={protocol}
                  onChange={(e) => setProtocol(e.target.value as 'TCP' | 'UDP' | 'ICMP')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="TCP">TCP</option>
                  <option value="UDP">UDP</option>
                  <option value="ICMP">ICMP</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Destination Port</label>
                <input
                  type="number"
                  value={port}
                  onChange={(e) => setPort(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'HTTPS (443)', proto: 'TCP' as const, port: 443, src: '192.168.1.50' },
                { label: 'Telnet (23)', proto: 'TCP' as const, port: 23, src: '203.0.113.5' },
                { label: 'External SSH (22)', proto: 'TCP' as const, port: 22, src: '45.33.32.156' },
                { label: 'LAN DNS (53)', proto: 'UDP' as const, port: 53, src: '192.168.1.25' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setProtocol(p.proto);
                    setPort(p.port);
                    setSrcIp(p.src);
                  }}
                  className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium hover:bg-slate-200 dark:bg-slate-800"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <Play className="h-3.5 w-3.5" /> Evaluate Packet
            </button>
          </form>

          {testResult && (
            <div className="mt-4 space-y-2.5">
              <div
                className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${
                  testResult.decision === 'ALLOW'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                }`}
              >
                {testResult.decision === 'ALLOW' ? (
                  <ShieldCheck className="h-5 w-5 shrink-0" />
                ) : (
                  <ShieldAlert className="h-5 w-5 shrink-0" />
                )}
                <div>
                  <div>PACKET {testResult.decision}ED</div>
                  <div className="font-normal text-slate-600 dark:text-slate-300">{testResult.reason}</div>
                </div>
              </div>

              <div className="max-h-40 space-y-1 overflow-y-auto text-[11px]">
                {testResult.evaluation_trace.map((t) => (
                  <div key={t.rule_id} className="flex justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60">
                    <span>
                      #{t.priority} {t.name}
                    </span>
                    <span className="font-mono font-semibold text-cyan-500">{t.result}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Security Pillars & Secure vs Insecure Examples */}
      {concepts && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {concepts.pillars.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</h3>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{p.summary}</p>
                <ul className="mt-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  {p.key_points.map((kp) => (
                    <li key={kp}>• {kp}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Secure vs Insecure Connections (Packet Payload Inspection)
            </h3>
            <div className="mt-4 space-y-4">
              {concepts.comparisons.map((c) => (
                <div key={c.scenario} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-rose-500">
                      <Unlock className="h-4 w-4" /> Insecure: {c.scenario} ({c.insecure.protocol})
                    </div>
                    <code className="mt-2 block rounded bg-slate-950 p-2 font-mono text-[11px] text-rose-300">
                      {c.insecure.payload}
                    </code>
                    <p className="mt-1.5 text-slate-600 dark:text-slate-300">{c.insecure.risk}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-500">
                      <Lock className="h-4 w-4" /> Secure: {c.scenario} ({c.secure.protocol})
                    </div>
                    <code className="mt-2 block rounded bg-slate-950 p-2 font-mono text-[11px] text-emerald-300">
                      {c.secure.payload}
                    </code>
                    <p className="mt-1.5 text-slate-600 dark:text-slate-300">{c.secure.benefit}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
