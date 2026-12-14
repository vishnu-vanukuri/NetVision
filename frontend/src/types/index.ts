export type ModuleId =
  | 'overview'
  | 'topology'
  | 'osi'
  | 'tcp-udp'
  | 'subnetting'
  | 'monitoring'
  | 'dns-dhcp'
  | 'security'
  | 'lab'
  | 'learning';

export interface UserPreferences {
  theme: 'dark' | 'light';
  active_module: ModuleId;
  completed_modules: string[];
  quiz_best_score: number;
  quiz_attempts: number;
}

export interface SimulationHistoryItem {
  id: number;
  module: string;
  action: string;
  summary: string;
  details: Record<string, unknown>;
  status: string;
  created_at: string;
}

export type DeviceType = 'pc' | 'router' | 'switch' | 'server';

export interface TopologyNodeData {
  id: string;
  type: DeviceType;
  label: string;
  ip: string;
  mac: string;
  subnet: string;
  gateway: string;
  x: number;
  y: number;
}

export interface TopologyEdgeData {
  id: string;
  source: string;
  target: string;
  bandwidth: string;
  latency_ms: number;
}

export interface TopologyState {
  name: string;
  nodes: TopologyNodeData[];
  edges: TopologyEdgeData[];
}

export interface PacketHop {
  step: number;
  node_id: string;
  label: string;
  type: DeviceType;
  ip: string;
  mac: string;
  ttl: number;
  hop_latency_ms: number;
  bandwidth: string;
  action: string;
}

export interface PacketSimulationResult {
  reachable: boolean;
  source_ip: string;
  dest_ip: string;
  protocol: string;
  payload_size_bytes?: number;
  path: string[];
  edge_ids: string[];
  hops: PacketHop[];
  total_latency_ms: number;
  message: string;
}

export interface OsiLayer {
  layer: number;
  name: string;
  pdu: string;
  function: string;
  protocols: string[];
  devices: string[];
  real_world_example: string;
  encapsulation_header: string;
}

export interface TcpUdpEvent {
  step: number;
  phase: string;
  direction: string;
  label: string;
  status: 'delivered' | 'dropped' | 'retransmitted' | 'ack';
  latency_ms: number;
  detail: string;
}

export interface TcpUdpResult {
  summary: {
    protocol: 'TCP' | 'UDP';
    scenario: { label: string; recommended: string; port: number; payload: string };
    connection_oriented: boolean;
    overhead_bytes: number;
    packets_sent: number;
    packets_delivered: number;
    packets_lost: number;
    retransmissions: number;
    delivery_rate_pct: number;
    total_time_ms: number;
    takeaway: string;
  };
  events: TcpUdpEvent[];
}

export interface SubnetResult {
  input: string;
  ip_address: string;
  cidr: number;
  subnet_mask: string;
  wildcard_mask: string;
  network_address: string;
  broadcast_address: string;
  first_usable: string;
  last_usable: string;
  usable_range: string;
  total_addresses: number;
  usable_hosts: number;
  ip_binary: string;
  mask_binary: string;
  ip_class: string;
  scope: string;
}

export interface MonitoringSample {
  timestamp: string;
  download_mbps: number;
  upload_mbps: number;
  bandwidth_utilization_pct: number;
  latency_ms: number;
  jitter_ms: number;
  packet_loss_pct: number;
  packets_tx: number;
  packets_rx: number;
  packets_dropped: number;
  connection_status: string;
}

export interface MonitoringResponse {
  mode: 'normal' | 'heavy_load' | 'packet_loss';
  uptime_seconds: number;
  current: MonitoringSample;
  series: MonitoringSample[];
  interfaces: Array<{
    name: string;
    ip: string;
    speed: string;
    status: string;
    rx_mbps: number;
    tx_mbps: number;
  }>;
  protocol_mix: Array<{
    protocol: string;
    share_pct: number;
    mbps: number;
  }>;
}

export interface FirewallRule {
  id: number;
  priority: number;
  name: string;
  action: 'ALLOW' | 'DENY';
  protocol: 'TCP' | 'UDP' | 'ICMP' | 'ANY';
  source_ip: string;
  dest_port: string;
  enabled: number;
  description: string;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
}

export interface InterviewQA {
  id: string;
  category: string;
  difficulty: string;
  question: string;
  answer: string;
}
