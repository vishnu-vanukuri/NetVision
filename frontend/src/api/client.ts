import type {
  FirewallRule,
  InterviewQA,
  MonitoringResponse,
  OsiLayer,
  PacketSimulationResult,
  QuizQuestion,
  SimulationHistoryItem,
  SubnetResult,
  TcpUdpResult,
  TopologyState,
  UserPreferences,
} from '../types';

const rawApiHost = (import.meta.env.VITE_API_HOST as string | undefined)?.trim();
export const API_ORIGIN = rawApiHost
  ? rawApiHost.startsWith('http://') || rawApiHost.startsWith('https://')
    ? rawApiHost.replace(/\/+$/, '')
    : rawApiHost.includes('.') || rawApiHost.startsWith('localhost')
    ? `https://${rawApiHost.replace(/\/+$/, '')}`
    : `https://${rawApiHost.replace(/\/+$/, '')}.onrender.com`
  : '';
const API_BASE = `${API_ORIGIN}/api`;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody.detail) detail = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail);
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Preferences & History
  getPreferences: () => request<UserPreferences>('/preferences'),
  updatePreferences: (data: {
    theme?: 'dark' | 'light';
    active_module?: string;
    completed_module?: string;
    quiz_score?: number;
  }) => request<UserPreferences>('/preferences', { method: 'PUT', body: JSON.stringify(data) }),
  resetProgress: () => request<UserPreferences>('/preferences/reset-progress', { method: 'POST' }),
  getHistory: (limit = 25) => request<{ history: SimulationHistoryItem[]; total: number }>(`/history?limit=${limit}`),
  clearHistory: () => request<{ status: string }>('/history', { method: 'DELETE' }),

  // Module 1: Topology
  getTopology: () => request<TopologyState>('/topology'),
  saveTopology: (topology: TopologyState) =>
    request<{ status: string } & TopologyState>('/topology', { method: 'PUT', body: JSON.stringify(topology) }),
  resetTopology: (preset = 'campus') =>
    request<TopologyState>(`/topology/reset?preset=${encodeURIComponent(preset)}`, { method: 'POST' }),
  simulatePacket: (payload: { source_id: string; dest_id: string; protocol: string; payload_size_bytes: number }) =>
    request<PacketSimulationResult>('/topology/simulate', { method: 'POST', body: JSON.stringify(payload) }),

  // Module 2: OSI
  getOsiLayers: () => request<{ layers: OsiLayer[] }>('/networking/osi-layers'),

  // Module 3: TCP vs UDP
  simulateTcpUdp: (payload: {
    protocol: 'TCP' | 'UDP';
    scenario: 'web_browsing' | 'file_transfer' | 'video_streaming' | 'online_gaming';
    packet_count: number;
    drop_rate_percent: number;
  }) => request<TcpUdpResult>('/networking/tcp-udp/simulate', { method: 'POST', body: JSON.stringify(payload) }),

  // Module 4: Subnetting & IP
  calculateSubnet: (payload: { ip_address: string; cidr: number }) =>
    request<SubnetResult>('/networking/subnet/calculate', { method: 'POST', body: JSON.stringify(payload) }),
  checkSubnetPractice: (payload: {
    ip_address: string;
    cidr: number;
    network_address: string;
    broadcast_address: string;
    usable_hosts: number;
  }) =>
    request<{
      correct: boolean;
      checks: Record<string, { passed: boolean; expected: string | number; submitted: string | number }>;
    }>('/networking/subnet/check-practice', { method: 'POST', body: JSON.stringify(payload) }),
  getIpReference: () =>
    request<{
      ipv4_vs_ipv6: Array<{ feature: string; ipv4: string; ipv6: string }>;
      private_ranges: Array<{ range: string; span: string; use_case: string }>;
      public_examples: Array<{ ip: string; owner: string; purpose: string }>;
    }>('/networking/ip-reference'),

  // Module 5: Monitoring
  getMonitoringMetrics: (points = 16) => request<MonitoringResponse>(`/monitoring/metrics?points=${points}`),
  setMonitoringMode: (mode: 'normal' | 'heavy_load' | 'packet_loss') =>
    request<{ mode: string; message: string }>(`/monitoring/mode?mode=${mode}`, { method: 'POST' }),

  // Module 6: DNS & DHCP
  simulateDns: (payload: { domain: string; record_type: string }) =>
    request<{
      domain: string;
      record_type: string;
      answer: string;
      ttl_seconds: number;
      total_latency_ms: number;
      steps: Array<{ step: number; from: string; to: string; query: string; response: string; latency_ms: number }>;
    }>('/networking/dns/simulate', { method: 'POST', body: JSON.stringify(payload) }),
  simulateDhcp: (payload: { client_name: string; client_mac: string; subnet: string }) =>
    request<{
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
    }>('/networking/dhcp/simulate', { method: 'POST', body: JSON.stringify(payload) }),

  // Module 7: Security
  getFirewallRules: () => request<{ rules: FirewallRule[] }>('/security/firewall/rules'),
  createFirewallRule: (payload: {
    priority: number;
    name: string;
    action: 'ALLOW' | 'DENY';
    protocol: 'TCP' | 'UDP' | 'ICMP' | 'ANY';
    source_ip: string;
    dest_port: string;
    description: string;
  }) => request<{ rule: FirewallRule }>('/security/firewall/rules', { method: 'POST', body: JSON.stringify(payload) }),
  toggleFirewallRule: (id: number) =>
    request<{ rule: FirewallRule }>(`/security/firewall/rules/${id}/toggle`, { method: 'PATCH' }),
  deleteFirewallRule: (id: number) => request<{ status: string }>(`/security/firewall/rules/${id}`, { method: 'DELETE' }),
  resetFirewallRules: () => request<{ rules: FirewallRule[] }>('/security/firewall/reset', { method: 'POST' }),
  testFirewallPacket: (payload: { source_ip: string; dest_ip: string; protocol: 'TCP' | 'UDP' | 'ICMP'; dest_port: number }) =>
    request<{
      decision: 'ALLOW' | 'DENY';
      matched_rule: FirewallRule | null;
      reason: string;
      evaluation_trace: Array<{ rule_id: number; priority: number; name: string; result: string }>;
    }>('/security/firewall/test', { method: 'POST', body: JSON.stringify(payload) }),
  getSecurityConcepts: () =>
    request<{
      pillars: Array<{ id: string; title: string; summary: string; key_points: string[] }>;
      comparisons: Array<{
        scenario: string;
        insecure: { protocol: string; payload: string; risk: string };
        secure: { protocol: string; payload: string; benefit: string };
      }>;
    }>('/security/concepts'),

  // Module 8: Practical Lab
  labPing: (payload: { target: string; count: number }) =>
    request<{
      command: string;
      target: string;
      resolved_ip: string;
      replies: Array<{ seq: number; bytes: number; ttl: number; time_ms: number; line: string }>;
      stats: { transmitted: number; received: number; loss_pct: number; min_ms: number; avg_ms: number; max_ms: number };
      explanation: string;
    }>('/lab/ping', { method: 'POST', body: JSON.stringify(payload) }),
  labTraceroute: (payload: { target: string }) =>
    request<{
      command: string;
      target: string;
      hops: Array<{ hop: number; host: string; ip: string; rtt1: number; rtt2: number; rtt3: number; note: string }>;
      explanation: string;
    }>('/lab/traceroute', { method: 'POST', body: JSON.stringify(payload) }),
  labDnsLookup: (payload: { domain: string; record_type: string }) =>
    request<{
      command: string;
      server: string;
      domain: string;
      record_type: string;
      answer: string;
      ttl: number;
      query_time_ms: number;
      explanation: string;
    }>('/lab/dns-lookup', { method: 'POST', body: JSON.stringify(payload) }),
  labTcpHandshake: (payload: { client_ip: string; server_ip: string; port: number }) =>
    request<{
      steps: Array<{
        step: number;
        packet: string;
        flags: string;
        seq: number;
        ack: number;
        client_state: string;
        server_state: string;
        detail: string;
      }>;
      explanation: string;
    }>('/lab/tcp-handshake', { method: 'POST', body: JSON.stringify(payload) }),
  labRouterSwitch: (payload: { source_mac: string; source_ip: string; dest_ip: string }) =>
    request<{
      steps: Array<{ layer: string; device: string; action: string }>;
      summary: string;
    }>('/lab/router-switch', { method: 'POST', body: JSON.stringify(payload) }),

  // Learning Center & Search
  getQuiz: () => request<{ questions: QuizQuestion[] }>('/learning/quiz'),
  submitQuiz: (answers: Record<string, number>) =>
    request<{
      score: number;
      correct_count: number;
      total_questions: number;
      best_score: number;
      attempts: number;
      results: Array<{
        id: string;
        topic: string;
        question: string;
        chosen_index: number;
        correct_index: number;
        is_correct: boolean;
        explanation: string;
      }>;
    }>('/learning/quiz/submit', { method: 'POST', body: JSON.stringify({ answers }) }),
  getInterviewQa: () => request<{ items: InterviewQA[] }>('/learning/interview-qa'),
  searchTopics: (q: string) =>
    request<{
      topics: Array<{ title: string; module: string; keywords: string; summary: string }>;
      interview_matches: InterviewQA[];
    }>(`/learning/search?q=${encodeURIComponent(q)}`),
};
