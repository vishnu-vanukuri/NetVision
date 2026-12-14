import React, { useState } from 'react';
import { ArrowRight, Play, Terminal } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';

type LabTab = 'ping' | 'traceroute' | 'dns' | 'handshake' | 'router-switch';

export const PracticalLab: React.FC = () => {
  const { markModuleCompleted, setActiveModule } = useApp();
  const [tab, setTab] = useState<LabTab>('ping');
  const [target, setTarget] = useState('8.8.8.8');
  const [domain, setDomain] = useState('openai.com');
  const [recordType, setRecordType] = useState<'A' | 'AAAA' | 'MX' | 'NS'>('A');
  const [outputLines, setOutputLines] = useState<string[]>([
    'NetVision Practical Lab ready. Choose a diagnostic tool above and click Run.',
  ]);
  const [explanation, setExplanation] = useState(
    'Run any networking tool to observe simulated diagnostic output and learn how packets behave.'
  );
  const [structuredSteps, setStructuredSteps] = useState<Array<{ title: string; detail: string }>>([]);

  const runTool = async () => {
    markModuleCompleted('lab');
    setStructuredSteps([]);

    try {
      if (tab === 'ping') {
      const res = await api.labPing({ target, count: 4 });
      setOutputLines([
        `$ ${res.command}`,
        `PING ${res.target} (${res.resolved_ip}) 32 bytes of data.`,
        ...res.replies.map((r) => r.line),
        `--- ${res.target} ping statistics ---`,
        `${res.stats.transmitted} packets transmitted, ${res.stats.received} received, ${res.stats.loss_pct}% packet loss`,
        `rtt min/avg/max = ${res.stats.min_ms}/${res.stats.avg_ms}/${res.stats.max_ms} ms`,
      ]);
      setExplanation(res.explanation);
    } else if (tab === 'traceroute') {
      const res = await api.labTraceroute({ target });
      setOutputLines([
        `$ ${res.command}`,
        ...res.hops.map((h) => ` ${h.hop}  ${h.host} (${h.ip})  ${h.rtt1} ms  ${h.rtt2} ms  ${h.rtt3} ms`),
      ]);
      setStructuredSteps(res.hops.map((h) => ({ title: `Hop ${h.hop}: ${h.host} (${h.ip})`, detail: h.note })));
      setExplanation(res.explanation);
    } else if (tab === 'dns') {
      const res = await api.labDnsLookup({ domain, record_type: recordType });
      setOutputLines([
        `$ ${res.command}`,
        `;; SERVER: ${res.server}`,
        `;; QUESTION SECTION: ${res.domain}. IN ${res.record_type}`,
        `;; ANSWER SECTION:`,
        `${res.domain}.   ${res.ttl}   IN   ${res.record_type}   ${res.answer}`,
        `;; Query time: ${res.query_time_ms} msec`,
      ]);
      setExplanation(res.explanation);
    } else if (tab === 'handshake') {
      const res = await api.labTcpHandshake({ client_ip: '192.168.1.10', server_ip: '93.184.216.34', port: 443 });
      setOutputLines([
        `$ tcp-handshake-trace 192.168.1.10 -> 93.184.216.34:443`,
        ...res.steps.map(
          (s) => `[${s.step}] ${s.packet} (${s.flags}) seq=${s.seq} ack=${s.ack} | Client:${s.client_state} | Server:${s.server_state}`
        ),
      ]);
      setStructuredSteps(res.steps.map((s) => ({ title: `Step ${s.step}: ${s.packet}`, detail: s.detail })));
      setExplanation(res.explanation);
    } else if (tab === 'router-switch') {
      const res = await api.labRouterSwitch({
        source_mac: '00:1A:2B:3C:4D:01',
        source_ip: '192.168.1.10',
        dest_ip: '10.0.0.50',
      });
      setOutputLines([
        `$ l2-l3-forward-trace 192.168.1.10 -> 10.0.0.50`,
        ...res.steps.map((s, idx) => `[${idx + 1}] ${s.layer} @ ${s.device}: ${s.action}`),
      ]);
        setStructuredSteps(res.steps.map((s) => ({ title: `${s.layer} — ${s.device}`, detail: s.action })));
        setExplanation(res.summary);
      }
    } catch (err) {
      setOutputLines([`Error: ${err instanceof Error ? err.message : 'Unable to reach Lab API'}`]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Module 8: Practical Networking Lab
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Interactive simulated diagnostics: Ping, Traceroute, DNS Lookup, TCP Handshake, Packet Delivery & Switch/Router routing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveModule('topology')}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-600 hover:bg-cyan-500/20 dark:text-cyan-300"
        >
          Visual Packet Delivery (Topology) <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Lab Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ping' as LabTab, label: 'Ping (ICMP)' },
          { id: 'traceroute' as LabTab, label: 'Traceroute' },
          { id: 'dns' as LabTab, label: 'DNS Lookup (dig)' },
          { id: 'handshake' as LabTab, label: 'TCP 3-Way Handshake' },
          { id: 'router-switch' as LabTab, label: 'Router & Switch L2/L3' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === item.id
                ? 'bg-cyan-500 text-slate-950'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        {(tab === 'ping' || tab === 'traceroute') && (
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Target host or IP (e.g. 8.8.8.8 or google.com)"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        )}
        {tab === 'dns' && (
          <>
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Domain (e.g. openai.com)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as 'A' | 'AAAA' | 'MX' | 'NS')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="A">A</option>
              <option value="AAAA">AAAA</option>
              <option value="MX">MX</option>
              <option value="NS">NS</option>
            </select>
          </>
        )}
        {(tab === 'handshake' || tab === 'router-switch') && (
          <div className="flex-1 text-xs text-slate-500 dark:text-slate-300">
            {tab === 'handshake'
              ? 'Simulates Client (192.168.1.10) connecting to Web Server (93.184.216.34:443)'
              : 'Simulates PC (192.168.1.10) -> Switch (MAC table) -> Router (IP table) -> Server (10.0.0.50)'}
          </div>
        )}
        <button
          type="button"
          onClick={() => void runTool()}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
        >
          <Play className="h-3.5 w-3.5" /> Run Diagnostic
        </button>
      </div>

      {/* Simulated Terminal + Explanation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 font-mono text-xs text-emerald-400 shadow-lg lg:col-span-7">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-800 pb-2 text-slate-400">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <span>NetVision Simulated Network Terminal</span>
          </div>
          <div className="space-y-1.5 whitespace-pre-wrap leading-relaxed">
            {outputLines.map((line, i) => (
              <div key={i} className={line.startsWith('$') ? 'font-bold text-cyan-400' : ''}>
                {line}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs">
            <div className="font-bold text-cyan-700 dark:text-cyan-300">How This Works</div>
            <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-200">{explanation}</p>
          </div>

          {structuredSteps.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-bold text-slate-900 dark:text-white">Step Breakdown</div>
              {structuredSteps.map((st, idx) => (
                <div key={idx} className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                  <div className="font-bold text-cyan-600 dark:text-cyan-400">{st.title}</div>
                  <div className="mt-0.5 text-slate-600 dark:text-slate-300">{st.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
