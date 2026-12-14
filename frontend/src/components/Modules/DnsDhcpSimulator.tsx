import React, { useEffect, useState } from 'react';
import { ArrowRight, Globe, Play, RotateCcw, Server } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';

export const DnsDhcpSimulator: React.FC = () => {
  const { markModuleCompleted } = useApp();

  // DNS state
  const [domain, setDomain] = useState('example.com');
  const [recordType, setRecordType] = useState<'A' | 'AAAA' | 'MX' | 'CNAME' | 'TXT'>('A');
  const [dnsRes, setDnsRes] = useState<{
    domain: string;
    record_type: string;
    answer: string;
    ttl_seconds: number;
    total_latency_ms: number;
    steps: Array<{ step: number; from: string; to: string; query: string; response: string; latency_ms: number }>;
  } | null>(null);
  const [dnsVisibleSteps, setDnsVisibleSteps] = useState(0);

  // DHCP state
  const [clientName, setClientName] = useState('Student-Laptop');
  const [clientMac, setClientMac] = useState('AA:BB:CC:11:22:33');
  const [subnet, setSubnet] = useState('192.168.10.0/24');
  const [dhcpRes, setDhcpRes] = useState<{
    lease: {
      client_name: string;
      client_mac: string;
      assigned_ip: string;
      subnet_mask: string;
      gateway: string;
      dns_servers: string[];
      lease_duration: string;
    };
    steps: Array<{ step: number; phase: string; from: string; to: string; message: string; detail: string }>;
  } | null>(null);
  const [dhcpVisibleSteps, setDhcpVisibleSteps] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const runDns = async () => {
    setErrorMsg('');
    try {
      const res = await api.simulateDns({ domain, record_type: recordType });
      setDnsRes(res);
      setDnsVisibleSteps(1);
      markModuleCompleted('dns-dhcp');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach DNS API');
    }
  };

  const runDhcp = async () => {
    setErrorMsg('');
    try {
      const res = await api.simulateDhcp({ client_name: clientName, client_mac: clientMac, subnet });
      setDhcpRes(res);
      setDhcpVisibleSteps(1);
      markModuleCompleted('dns-dhcp');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach DHCP API');
    }
  };

  useEffect(() => {
    void runDns();
    void runDhcp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!dnsRes || dnsVisibleSteps >= dnsRes.steps.length) return;
    const t = setTimeout(() => setDnsVisibleSteps((v) => v + 1), 420);
    return () => clearTimeout(t);
  }, [dnsRes, dnsVisibleSteps]);

  useEffect(() => {
    if (!dhcpRes || dhcpVisibleSteps >= dhcpRes.steps.length) return;
    const t = setTimeout(() => setDhcpVisibleSteps((v) => v + 1), 480);
    return () => clearTimeout(t);
  }, [dhcpRes, dhcpVisibleSteps]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Module 6: DNS & DHCP Communication Simulator
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Trace how DNS resolves human-friendly domain names into IPs, and how DHCP automatically assigns IPs via DORA.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/15 px-4 py-2.5 text-xs font-medium text-rose-400">{errorMsg}</div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* DNS Simulator */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-cyan-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">DNS Resolution Flow</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setDomain('example.com');
                setRecordType('A');
                void runDns();
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-500"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Enter domain (e.g. github.com)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as 'A' | 'AAAA' | 'MX' | 'CNAME' | 'TXT')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="A">A (IPv4)</option>
              <option value="AAAA">AAAA (IPv6)</option>
              <option value="MX">MX (Mail)</option>
              <option value="CNAME">CNAME</option>
              <option value="TXT">TXT</option>
            </select>
            <button
              type="button"
              onClick={() => void runDns()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <Play className="h-3.5 w-3.5" /> Resolve
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {['google.com', 'github.com', 'example.com', 'wikipedia.org'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDomain(d)}
                className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                {d}
              </button>
            ))}
          </div>

          {dnsRes && (
            <>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-300">Resolved {dnsRes.record_type}: </span>
                  <code className="font-mono font-bold text-cyan-600 dark:text-cyan-300">{dnsRes.answer}</code>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  TTL {dnsRes.ttl_seconds}s • {dnsRes.total_latency_ms} ms
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {dnsRes.steps.slice(0, dnsVisibleSteps).map((s) => (
                  <div
                    key={s.step}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5 text-slate-900 dark:text-white">
                        <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] text-cyan-600 dark:text-cyan-300">
                          Step {s.step}
                        </span>
                        {s.from} <ArrowRight className="h-3 w-3 text-cyan-500" /> {s.to}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{s.latency_ms} ms</span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-cyan-600 dark:text-cyan-400">{s.query}</div>
                    <div className="mt-1 text-slate-600 dark:text-slate-300">{s.response}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* DHCP DORA Simulator */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-violet-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">DHCP Automatic IP Lease (DORA)</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setClientName('Student-Laptop');
                setSubnet('192.168.10.0/24');
                void runDhcp();
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-violet-500"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Hostname"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              value={clientMac}
              onChange={(e) => setClientMac(e.target.value)}
              placeholder="MAC Address"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              value={subnet}
              onChange={(e) => setSubnet(e.target.value)}
              placeholder="DHCP Pool CIDR"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="button"
            onClick={() => void runDhcp()}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-2 text-xs font-bold text-white hover:bg-violet-500"
          >
            <Play className="h-3.5 w-3.5" /> Request DHCP Lease (DORA)
          </button>

          {dhcpRes && (
            <>
              <div className="mt-4 space-y-2.5">
                {dhcpRes.steps.slice(0, dhcpVisibleSteps).map((s) => (
                  <div
                    key={s.step}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-2">
                        <span className="rounded bg-violet-500/20 px-2 py-0.5 text-[10px] font-extrabold text-violet-500">
                          {s.phase}
                        </span>
                        <span className="text-slate-900 dark:text-white">{s.from}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">→ {s.to}</span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-violet-500">{s.message}</div>
                    <div className="mt-1 text-slate-600 dark:text-slate-300">{s.detail}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
                <div className="font-bold text-emerald-600 dark:text-emerald-300">Assigned Client Lease Configuration</div>
                <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div>IP: <strong>{dhcpRes.lease.assigned_ip}</strong></div>
                  <div>Mask: <strong>{dhcpRes.lease.subnet_mask}</strong></div>
                  <div>Gateway: <strong>{dhcpRes.lease.gateway}</strong></div>
                  <div>DNS: <strong>{dhcpRes.lease.dns_servers.join(', ')}</strong></div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
