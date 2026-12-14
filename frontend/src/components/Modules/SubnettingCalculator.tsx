import React, { useEffect, useState } from 'react';
import { Calculator, CheckCircle2, HelpCircle, RefreshCw, XCircle } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { SubnetResult } from '../../types';

const PRACTICE_PROBLEMS = [
  { ip: '192.168.10.45', cidr: 24 },
  { ip: '172.16.45.130', cidr: 26 },
  { ip: '10.20.8.200', cidr: 25 },
  { ip: '192.168.50.77', cidr: 28 },
];

export const SubnettingCalculator: React.FC = () => {
  const { markModuleCompleted } = useApp();
  const [ipAddress, setIpAddress] = useState('192.168.1.42');
  const [cidr, setCidr] = useState(24);
  const [result, setResult] = useState<SubnetResult | null>(null);
  const [error, setError] = useState('');

  const [reference, setReference] = useState<{
    ipv4_vs_ipv6: Array<{ feature: string; ipv4: string; ipv6: string }>;
    private_ranges: Array<{ range: string; span: string; use_case: string }>;
    public_examples: Array<{ ip: string; owner: string; purpose: string }>;
  } | null>(null);

  // Practice mode
  const [problemIdx, setProblemIdx] = useState(0);
  const [ansNet, setAnsNet] = useState('');
  const [ansBcast, setAnsBcast] = useState('');
  const [ansHosts, setAnsHosts] = useState('');
  const [practiceFeedback, setPracticeFeedback] = useState<{
    correct: boolean;
    checks: Record<string, { passed: boolean; expected: string | number; submitted: string | number }>;
  } | null>(null);

  const calculate = async (ip = ipAddress, prefix = cidr) => {
    setError('');
    try {
      const res = await api.calculateSubnet({ ip_address: ip, cidr: prefix });
      setResult(res);
      markModuleCompleted('subnetting');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid IPv4 input');
    }
  };

  useEffect(() => {
    void calculate('192.168.1.42', 24);
    api.getIpReference().then(setReference).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentProblem = PRACTICE_PROBLEMS[problemIdx];

  const handleCheckPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.checkSubnetPractice({
      ip_address: currentProblem.ip,
      cidr: currentProblem.cidr,
      network_address: ansNet,
      broadcast_address: ansBcast,
      usable_hosts: Number(ansHosts) || 0,
    });
    setPracticeFeedback(res);
  };

  const nextPractice = () => {
    setProblemIdx((prev) => (prev + 1) % PRACTICE_PROBLEMS.length);
    setAnsNet('');
    setAnsBcast('');
    setAnsHosts('');
    setPracticeFeedback(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Module 4: IP Addressing & Subnetting Lab
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Calculate network/broadcast boundaries, inspect binary subnet masks, compare IPv4 vs IPv6, and test your skills.
        </p>
      </div>

      {/* Calculator + Practice Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Calculator className="h-4 w-4 text-cyan-500" />
            IPv4 Subnet Calculator
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-500">IPv4 Address</label>
              <input
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="e.g. 192.168.1.42"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">CIDR Prefix (/{cidr})</label>
              <input
                type="range"
                min={8}
                max={32}
                value={cidr}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCidr(val);
                  void calculate(ipAddress, val);
                }}
                className="mt-3 w-full accent-cyan-500"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void calculate()}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              Calculate Subnet
            </button>
            {['10.0.5.20/16', '172.16.40.15/22', '192.168.1.42/26', '8.8.8.8/24'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  const [ip, p] = preset.split('/');
                  setIpAddress(ip);
                  setCidr(Number(p));
                  void calculate(ip, Number(p));
                }}
                className="rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                {preset}
              </button>
            ))}
          </div>

          {error && <div className="mt-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-400">{error}</div>}

          {result && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Network Address</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-cyan-600 dark:text-cyan-400">
                    {result.network_address}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Broadcast Address</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-amber-500">{result.broadcast_address}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Subnet Mask</div>
                  <div className="mt-0.5 font-mono text-sm font-bold">{result.subnet_mask}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70 sm:col-span-2">
                  <div className="text-[11px] text-slate-500">Usable Host Range</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-emerald-500">{result.usable_range}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <div className="text-[11px] text-slate-500">Usable Hosts</div>
                  <div className="mt-0.5 font-mono text-sm font-bold">{result.usable_hosts.toLocaleString()}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-lg bg-indigo-500/15 px-2.5 py-1 font-semibold text-indigo-500">
                  {result.ip_class}
                </span>
                <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-500">
                  {result.scope}
                </span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono dark:bg-slate-800">
                  Wildcard: {result.wildcard_mask}
                </span>
              </div>

              <div className="rounded-xl bg-slate-950 p-3.5 font-mono text-xs text-slate-300">
                <div>
                  <span className="text-slate-500">IP Binary:   </span>
                  <span className="text-cyan-400">{result.ip_binary}</span>
                </div>
                <div className="mt-1">
                  <span className="text-slate-500">Mask Binary: </span>
                  <span className="text-emerald-400">{result.mask_binary}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Subnetting Practice Calculator */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <HelpCircle className="h-4 w-4 text-amber-500" />
              Subnetting Practice Challenge
            </div>
            <button
              type="button"
              onClick={nextPractice}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <RefreshCw className="h-3 w-3" /> Next Problem
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
            <div className="text-xs text-amber-700 dark:text-amber-300">Find subnet details for:</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
              {currentProblem.ip}/{currentProblem.cidr}
            </div>
          </div>

          <form onSubmit={handleCheckPractice} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Network Address</label>
              <input
                type="text"
                required
                value={ansNet}
                onChange={(e) => setAnsNet(e.target.value)}
                placeholder="e.g. 192.168.10.0"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Broadcast Address</label>
              <input
                type="text"
                required
                value={ansBcast}
                onChange={(e) => setAnsBcast(e.target.value)}
                placeholder="e.g. 192.168.10.255"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Usable Host Count</label>
              <input
                type="number"
                required
                value={ansHosts}
                onChange={(e) => setAnsHosts(e.target.value)}
                placeholder="e.g. 254"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              Verify My Answer
            </button>
          </form>

          {practiceFeedback && (
            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-1.5 font-bold">
                {practiceFeedback.correct ? (
                  <span className="flex items-center gap-1 text-emerald-500">
                    <CheckCircle2 className="h-4 w-4" /> Perfect! All 3 values match.
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-rose-500">
                    <XCircle className="h-4 w-4" /> Review the expected values below:
                  </span>
                )}
              </div>
              {Object.entries(practiceFeedback.checks).map(([field, detail]) => (
                <div key={field} className="flex justify-between font-mono text-[11px]">
                  <span className="capitalize text-slate-500">{field.replace('_', ' ')}:</span>
                  <span className={detail.passed ? 'text-emerald-500' : 'text-rose-400'}>
                    {detail.passed ? `✓ ${detail.expected}` : `Expected ${detail.expected}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* IPv4 vs IPv6 + Private & Public IP Reference */}
      {reference && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">IPv4 vs IPv6 Comparison</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 dark:border-slate-800">
                    <th className="py-2 pr-2">Feature</th>
                    <th className="py-2 pr-2">IPv4</th>
                    <th className="py-2">IPv6</th>
                  </tr>
                </thead>
                <tbody>
                  {reference.ipv4_vs_ipv6.map((row) => (
                    <tr key={row.feature} className="border-b border-slate-100 dark:border-slate-800/60">
                      <td className="py-2 pr-2 font-semibold">{row.feature}</td>
                      <td className="py-2 pr-2 text-slate-600 dark:text-slate-300">{row.ipv4}</td>
                      <td className="py-2 text-cyan-600 dark:text-cyan-400">{row.ipv6}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Private IP Ranges (RFC 1918)</h3>
              <div className="mt-3 space-y-2">
                {reference.private_ranges.map((r) => (
                  <div key={r.range} className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                    <div className="flex justify-between font-mono font-bold text-emerald-500">
                      <span>{r.range}</span>
                      <span className="text-slate-400">{r.span}</span>
                    </div>
                    <div className="mt-1 text-slate-600 dark:text-slate-300">{r.use_case}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Public IP Examples</h3>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {reference.public_examples.map((p) => (
                  <div key={p.ip} className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                    <div className="font-mono font-bold text-cyan-500">{p.ip}</div>
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{p.owner}</div>
                    <div className="text-[11px] text-slate-500">{p.purpose}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
