import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Connection,
  Controls,
  Edge,
  Handle,
  MiniMap,
  Node,
  NodeProps,
  Position,
  ReactFlow,
  addEdge,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  CheckCircle2,
  Link2,
  Monitor,
  Play,
  Plus,
  RotateCcw,
  Router,
  Save,
  Server,
  Share2,
  Trash2,
} from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import type { DeviceType, PacketSimulationResult, TopologyEdgeData, TopologyNodeData } from '../../types';

interface CustomNodeData extends Record<string, unknown> {
  label: string;
  deviceType: DeviceType;
  ip: string;
  mac: string;
  isActiveHop?: boolean;
  isSource?: boolean;
  isDest?: boolean;
}

const DEVICE_STYLES: Record<DeviceType, { icon: React.FC<{ className?: string }>; badge: string; ring: string }> = {
  pc: { icon: Monitor, badge: 'bg-sky-500/15 text-sky-400', ring: 'border-sky-500/40' },
  switch: { icon: Share2, badge: 'bg-emerald-500/15 text-emerald-400', ring: 'border-emerald-500/40' },
  router: { icon: Router, badge: 'bg-amber-500/15 text-amber-400', ring: 'border-amber-500/40' },
  server: { icon: Server, badge: 'bg-violet-500/15 text-violet-400', ring: 'border-violet-500/40' },
};

const NetworkDeviceNode: React.FC<NodeProps<Node<CustomNodeData>>> = ({ data, selected }) => {
  const style = DEVICE_STYLES[data.deviceType] || DEVICE_STYLES.pc;
  const Icon = style.icon;

  return (
    <div
      className={`min-w-[165px] rounded-xl border-2 bg-white px-3 py-2.5 shadow-md transition-all dark:bg-slate-900 ${
        data.isActiveHop
          ? 'border-cyan-400 ring-4 ring-cyan-400/30 scale-105'
          : selected
          ? 'border-cyan-500'
          : style.ring
      }`}
    >
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-cyan-500" />
      <div className="flex items-center gap-2.5">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.badge}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-xs font-bold text-slate-900 dark:text-white">{data.label}</span>
            {data.isSource && (
              <span className="rounded bg-cyan-500 px-1 text-[9px] font-bold text-slate-950">SRC</span>
            )}
            {data.isDest && (
              <span className="rounded bg-emerald-500 px-1 text-[9px] font-bold text-slate-950">DST</span>
            )}
          </div>
          <div className="font-mono text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">{data.ip}</div>
          <div className="font-mono text-[9px] text-slate-400">{data.mac}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-cyan-500" />
    </div>
  );
};

const nodeTypes = { networkDevice: NetworkDeviceNode };

export const TopologySimulator: React.FC = () => {
  const { markModuleCompleted } = useApp();
  const [topologyName, setTopologyName] = useState('Campus LAN to Server Farm');
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<CustomNodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [rawNodes, setRawNodes] = useState<TopologyNodeData[]>([]);

  const [sourceId, setSourceId] = useState('pc-1');
  const [destId, setDestId] = useState('srv-1');
  const [protocol, setProtocol] = useState<'HTTPS' | 'HTTP' | 'ICMP' | 'DNS' | 'SSH'>('HTTPS');
  const [simResult, setSimResult] = useState<PacketSimulationResult | null>(null);
  const [activeHopIndex, setActiveHopIndex] = useState<number>(-1);
  const [isAnimating, setIsAnimating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Add device form
  const [newType, setNewType] = useState<DeviceType>('pc');
  const [newLabel, setNewLabel] = useState('Student PC-3');
  const [newIp, setNewIp] = useState('192.168.1.25');

  // Quick link form
  const [linkA, setLinkA] = useState('');
  const [linkB, setLinkB] = useState('');

  const hydrateFlow = useCallback(
    (name: string, nList: TopologyNodeData[], eList: TopologyEdgeData[]) => {
      setTopologyName(name);
      setRawNodes(nList);
      setNodes(
        nList.map((n) => ({
          id: n.id,
          type: 'networkDevice',
          position: { x: n.x, y: n.y },
          data: {
            label: n.label,
            deviceType: n.type,
            ip: n.ip,
            mac: n.mac,
          },
        }))
      );
      setEdges(
        eList.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          label: `${e.bandwidth} (${e.latency_ms}ms)`,
          style: { strokeWidth: 2, stroke: '#64748b' },
          labelStyle: { fontSize: 10, fill: '#94a3b8' },
        }))
      );
      if (nList.length >= 2) {
        setSourceId(nList[0].id);
        setDestId(nList[nList.length - 1].id);
        setLinkA(nList[0].id);
        setLinkB(nList[1].id);
      }
    },
    [setEdges, setNodes]
  );

  useEffect(() => {
    api
      .getTopology()
      .then((data) => hydrateFlow(data.name, data.nodes, data.edges))
      .catch((err) => setErrorMsg(err.message));
  }, [hydrateFlow]);

  // Animate packet hops step-by-step
  useEffect(() => {
    if (!isAnimating || !simResult || !simResult.reachable || simResult.path.length === 0) return;

    if (activeHopIndex >= simResult.path.length - 1) {
      const doneTimer = setTimeout(() => setIsAnimating(false), 900);
      return () => clearTimeout(doneTimer);
    }

    const timer = setTimeout(() => {
      setActiveHopIndex((prev) => prev + 1);
    }, 850);
    return () => clearTimeout(timer);
  }, [isAnimating, activeHopIndex, simResult]);

  // Reflect active hop and animated path edges on React Flow nodes/edges
  const activeNodeId = simResult?.path?.[activeHopIndex];
  const decoratedNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          isActiveHop: n.id === activeNodeId,
          isSource: n.id === sourceId,
          isDest: n.id === destId,
        },
      })),
    [nodes, activeNodeId, sourceId, destId]
  );

  const activeEdgeSet = useMemo(() => new Set(simResult?.edge_ids || []), [simResult]);
  const decoratedEdges = useMemo(
    () =>
      edges.map((e) => {
        const onPath = activeEdgeSet.has(e.id);
        return {
          ...e,
          animated: onPath && isAnimating,
          className: onPath ? 'packet-active' : '',
          style: onPath ? { stroke: '#06b6d4', strokeWidth: 3 } : { stroke: '#64748b', strokeWidth: 2 },
        };
      }),
    [edges, activeEdgeSet, isAnimating]
  );

  const persistTopology = useCallback(
    async (customNodes?: Node<CustomNodeData>[], customEdges?: Edge[]) => {
      const targetNodes = customNodes || nodes;
      const targetEdges = customEdges || edges;
      const payload = {
        name: topologyName,
        nodes: targetNodes.map((n) => {
          const orig = rawNodes.find((r) => r.id === n.id);
          return {
            id: n.id,
            type: n.data.deviceType,
            label: n.data.label,
            ip: n.data.ip,
            mac: n.data.mac,
            subnet: orig?.subnet || '255.255.255.0',
            gateway: orig?.gateway || '192.168.1.1',
            x: Math.round(n.position.x),
            y: Math.round(n.position.y),
          };
        }),
        edges: targetEdges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          bandwidth: '1 Gbps',
          latency_ms: 2.0,
        })),
      };
      await api.saveTopology(payload);
      setRawNodes(payload.nodes);
      setStatusMsg('Topology saved to SQLite.');
      setTimeout(() => setStatusMsg(''), 2500);
    },
    [edges, nodes, rawNodes, topologyName]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) return;
      const newEdge: Edge = {
        id: `e-${connection.source}-${connection.target}-${Date.now()}`,
        source: connection.source,
        target: connection.target,
        label: '1 Gbps (2ms)',
        style: { strokeWidth: 2, stroke: '#64748b' },
      };
      setEdges((eds) => {
        const next = addEdge(newEdge, eds);
        void persistTopology(nodes, next);
        return next;
      });
    },
    [nodes, persistTopology, setEdges]
  );

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!newLabel.trim() || !newIp.trim()) return;
    const id = `${newType}-${Date.now().toString().slice(-4)}`;
    const hex = Math.floor(Math.random() * 200 + 20)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
    const addedNode: Node<CustomNodeData> = {
      id,
      type: 'networkDevice',
      position: { x: 160 + (nodes.length % 4) * 140, y: 90 + (nodes.length % 3) * 120 },
      data: {
        label: newLabel.trim(),
        deviceType: newType,
        ip: newIp.trim(),
        mac: `00:1A:2B:3C:55:${hex}`,
      },
    };
    const nextNodes = [...nodes, addedNode];
    setNodes(nextNodes);
    await persistTopology(nextNodes, edges);
    setNewLabel(`Device-${nodes.length + 1}`);
  };

  const handleQuickConnect = async () => {
    if (!linkA || !linkB || linkA === linkB) {
      setErrorMsg('Select two different devices to connect.');
      return;
    }
    const exists = edges.some(
      (ed) => (ed.source === linkA && ed.target === linkB) || (ed.source === linkB && ed.target === linkA)
    );
    if (exists) {
      setErrorMsg('These two devices are already connected.');
      return;
    }
    setErrorMsg('');
    const newEdge: Edge = {
      id: `e-${linkA}-${linkB}-${Date.now()}`,
      source: linkA,
      target: linkB,
      label: '1 Gbps (2ms)',
      style: { strokeWidth: 2, stroke: '#64748b' },
    };
    const nextEdges = [...edges, newEdge];
    setEdges(nextEdges);
    await persistTopology(nodes, nextEdges);
  };

  const handleDeleteSelected = async () => {
    const selectedIds = new Set(nodes.filter((n) => n.selected).map((n) => n.id));
    if (selectedIds.size === 0) {
      setErrorMsg('Click a device node in the canvas first to delete it.');
      return;
    }
    setErrorMsg('');
    const nextNodes = nodes.filter((n) => !selectedIds.has(n.id));
    const nextEdges = edges.filter((e) => !selectedIds.has(e.source) && !selectedIds.has(e.target));
    setNodes(nextNodes);
    setEdges(nextEdges);
    setSimResult(null);
    await persistTopology(nextNodes, nextEdges);
  };

  const handleSendPacket = async () => {
    setErrorMsg('');
    try {
      await persistTopology();
      const res = await api.simulatePacket({
        source_id: sourceId,
        dest_id: destId,
        protocol,
        payload_size_bytes: 1024,
      });
      setSimResult(res);
      setActiveHopIndex(0);
      setIsAnimating(res.reachable);
      markModuleCompleted('topology');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Simulation failed');
    }
  };

  const handleReset = async (preset: string) => {
    setErrorMsg('');
    setSimResult(null);
    setActiveHopIndex(-1);
    setIsAnimating(false);
    const data = await api.resetTopology(preset);
    hydrateFlow(data.name, data.nodes, data.edges);
    setStatusMsg(`Loaded '${data.name}' preset.`);
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const sourceNode = nodes.find((n) => n.id === sourceId);
  const destNode = nodes.find((n) => n.id === destId);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Module 1: Network Topology Simulator
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Drag devices, connect ports (drag handle-to-handle or use Link Devices), and watch packets travel hop-by-hop.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleReset('campus')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Campus Preset
          </button>
          <button
            type="button"
            onClick={() => handleReset('home')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Home Preset
          </button>
          <button
            type="button"
            onClick={() => handleReset('mesh')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Mesh Preset
          </button>
          <button
            type="button"
            onClick={() => void persistTopology()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 dark:bg-slate-700"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={() => handleReset('campus')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {(statusMsg || errorMsg) && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
            errorMsg
              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {/* Controls Bar: Send Packet + Add Device + Connect Devices */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Send Packet */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Simulate Packet Transmission</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-medium text-slate-500">Source Device</label>
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.data.label} ({n.data.ip})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-500">Destination Device</label>
              <select
                value={destId}
                onChange={(e) => setDestId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.data.label} ({n.data.ip})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <select
              value={protocol}
              onChange={(e) => setProtocol(e.target.value as 'HTTPS' | 'HTTP' | 'ICMP' | 'DNS' | 'SSH')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="HTTPS">HTTPS (TCP/443)</option>
              <option value="HTTP">HTTP (TCP/80)</option>
              <option value="ICMP">ICMP (Ping)</option>
              <option value="DNS">DNS (UDP/53)</option>
              <option value="SSH">SSH (TCP/22)</option>
            </select>
            <button
              type="button"
              onClick={handleSendPacket}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
            >
              <Play className="h-3.5 w-3.5" />
              Send Animated Packet
            </button>
          </div>
        </div>

        {/* Add Device */}
        <form
          onSubmit={handleAddDevice}
          className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Add Network Device</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as DeviceType)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="pc">Computer (PC)</option>
              <option value="switch">Switch</option>
              <option value="router">Router</option>
              <option value="server">Server</option>
            </select>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              value={newIp}
              onChange={(e) => setNewIp(e.target.value)}
              placeholder="IP Address"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="mt-2.5 flex gap-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Device
            </button>
            <button
              type="button"
              onClick={handleDeleteSelected}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
              title="Delete selected node"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Selected
            </button>
          </div>
        </form>

        {/* Connect Devices */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Connect Devices (Link Cable)</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <select
              value={linkA}
              onChange={(e) => setLinkA(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.data.label}
                </option>
              ))}
            </select>
            <select
              value={linkB}
              onChange={(e) => setLinkB(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.data.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleQuickConnect}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-600 hover:bg-cyan-500/20 dark:text-cyan-300"
          >
            <Link2 className="h-3.5 w-3.5" /> Connect Selected Devices
          </button>
        </div>
      </div>

      {/* Source/Dest IP Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            <strong className="text-slate-500">Topology:</strong>{' '}
            <span className="font-semibold text-slate-900 dark:text-white">{topologyName}</span>
          </span>
          <span>
            <strong className="text-slate-500">Source IP:</strong>{' '}
            <code className="rounded bg-cyan-500/10 px-2 py-0.5 font-mono font-semibold text-cyan-600 dark:text-cyan-400">
              {sourceNode?.data.ip || '--'}
            </code>
          </span>
          <span>
            <strong className="text-slate-500">Destination IP:</strong>{' '}
            <code className="rounded bg-emerald-500/10 px-2 py-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              {destNode?.data.ip || '--'}
            </code>
          </span>
        </div>
        {simResult && (
          <div className="flex items-center gap-1.5 font-semibold text-cyan-600 dark:text-cyan-400">
            <CheckCircle2 className="h-4 w-4" />
            {simResult.message}
          </div>
        )}
      </div>

      {/* React Flow Canvas + Hop Trace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="h-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 lg:col-span-2">
          <ReactFlow
            nodes={decoratedNodes}
            edges={decoratedEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background gap={18} size={1} />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>
        </div>

        <div className="flex h-[460px] flex-col rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Packet Hop-by-Hop Trace</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Layer 2 MACs rewrite per hop; Layer 3 IPs stay consistent.
          </p>
          <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
            {!simResult ? (
              <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">
                Click &ldquo;Send Animated Packet&rdquo; to inspect how routers and switches forward the packet.
              </div>
            ) : !simResult.reachable ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
                {simResult.message}
              </div>
            ) : (
              simResult.hops.map((hop, idx) => {
                const isCurrent = idx === activeHopIndex;
                const isPassed = idx < activeHopIndex;
                return (
                  <div
                    key={hop.step}
                    className={`rounded-xl border p-3 text-xs transition-all ${
                      isCurrent
                        ? 'border-cyan-400 bg-cyan-500/10 shadow-sm'
                        : isPassed
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-900 dark:text-white">
                        Hop {hop.step}: {hop.label}
                      </span>
                      <span className="font-mono text-[11px] text-cyan-500">TTL {hop.ttl}</span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      IP: {hop.ip} | MAC: {hop.mac}
                    </div>
                    <p className="mt-1.5 text-slate-600 dark:text-slate-300">{hop.action}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
