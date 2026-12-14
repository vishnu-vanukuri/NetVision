"""Module 1: Network Topology Simulator router."""

import json
from collections import deque
from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException
from app.database import (
    DEFAULT_TOPOLOGY_EDGES,
    DEFAULT_TOPOLOGY_NODES,
    get_connection,
    log_simulation,
)
from app.models import PacketSimulationRequest, TopologyPayload

router = APIRouter(prefix="/api/topology", tags=["Topology Simulator"])

PRESET_TOPOLOGIES: Dict[str, Dict[str, Any]] = {
    "campus": {
        "name": "Campus LAN to Server Farm",
        "nodes": DEFAULT_TOPOLOGY_NODES,
        "edges": DEFAULT_TOPOLOGY_EDGES,
    },
    "home": {
        "name": "Home Wi-Fi & Broadband Network",
        "nodes": [
            {"id": "pc-1", "type": "pc", "label": "Laptop", "ip": "192.168.0.101", "mac": "AA:11:22:33:44:01", "subnet": "255.255.255.0", "gateway": "192.168.0.1", "x": 100, "y": 110},
            {"id": "pc-2", "type": "pc", "label": "Smart TV", "ip": "192.168.0.102", "mac": "AA:11:22:33:44:02", "subnet": "255.255.255.0", "gateway": "192.168.0.1", "x": 100, "y": 290},
            {"id": "rtr-1", "type": "router", "label": "Home Router", "ip": "192.168.0.1", "mac": "AA:11:22:33:44:FE", "subnet": "255.255.255.0", "gateway": "100.64.0.1", "x": 380, "y": 200},
            {"id": "srv-1", "type": "server", "label": "Streaming CDN", "ip": "172.217.14.206", "mac": "BB:22:33:44:55:99", "subnet": "255.255.0.0", "gateway": "172.217.0.1", "x": 690, "y": 200},
        ],
        "edges": [
            {"id": "e-1", "source": "pc-1", "target": "rtr-1", "bandwidth": "600 Mbps", "latency_ms": 3.0},
            {"id": "e-2", "source": "pc-2", "target": "rtr-1", "bandwidth": "300 Mbps", "latency_ms": 4.5},
            {"id": "e-3", "source": "rtr-1", "target": "srv-1", "bandwidth": "1 Gbps", "latency_ms": 18.0},
        ],
    },
    "mesh": {
        "name": "Redundant Enterprise Star-Mesh",
        "nodes": [
            {"id": "pc-1", "type": "pc", "label": "Workstation A", "ip": "10.10.1.10", "mac": "CC:00:00:00:00:01", "subnet": "255.255.255.0", "gateway": "10.10.1.1", "x": 70, "y": 100},
            {"id": "pc-2", "type": "pc", "label": "Workstation B", "ip": "10.10.2.10", "mac": "CC:00:00:00:00:02", "subnet": "255.255.255.0", "gateway": "10.10.2.1", "x": 70, "y": 310},
            {"id": "sw-1", "type": "switch", "label": "Dist Switch A", "ip": "10.10.1.2", "mac": "CC:00:00:00:00:11", "subnet": "255.255.255.0", "gateway": "10.10.1.1", "x": 290, "y": 100},
            {"id": "sw-2", "type": "switch", "label": "Dist Switch B", "ip": "10.10.2.2", "mac": "CC:00:00:00:00:12", "subnet": "255.255.255.0", "gateway": "10.10.2.1", "x": 290, "y": 310},
            {"id": "rtr-1", "type": "router", "label": "Gateway Router 1", "ip": "10.10.1.1", "mac": "CC:00:00:00:00:A1", "subnet": "255.255.255.0", "gateway": "10.20.0.1", "x": 540, "y": 100},
            {"id": "rtr-2", "type": "router", "label": "Gateway Router 2", "ip": "10.10.2.1", "mac": "CC:00:00:00:00:A2", "subnet": "255.255.255.0", "gateway": "10.20.0.1", "x": 540, "y": 310},
            {"id": "srv-1", "type": "server", "label": "Database Cluster", "ip": "10.20.0.50", "mac": "CC:00:00:00:00:FF", "subnet": "255.255.255.0", "gateway": "10.20.0.1", "x": 790, "y": 205},
        ],
        "edges": [
            {"id": "e-1", "source": "pc-1", "target": "sw-1", "bandwidth": "1 Gbps", "latency_ms": 1.0},
            {"id": "e-2", "source": "pc-2", "target": "sw-2", "bandwidth": "1 Gbps", "latency_ms": 1.0},
            {"id": "e-3", "source": "sw-1", "target": "rtr-1", "bandwidth": "10 Gbps", "latency_ms": 1.5},
            {"id": "e-4", "source": "sw-2", "target": "rtr-2", "bandwidth": "10 Gbps", "latency_ms": 1.5},
            {"id": "e-5", "source": "rtr-1", "target": "rtr-2", "bandwidth": "40 Gbps", "latency_ms": 0.8},
            {"id": "e-6", "source": "rtr-1", "target": "srv-1", "bandwidth": "10 Gbps", "latency_ms": 3.2},
            {"id": "e-7", "source": "rtr-2", "target": "srv-1", "bandwidth": "10 Gbps", "latency_ms": 3.4},
        ],
    },
}


@router.get("")
def get_topology() -> Dict[str, Any]:
    """Load the saved network topology."""
    conn = get_connection()
    row = conn.execute("SELECT name, nodes_json, edges_json FROM topologies WHERE id = 1").fetchone()
    conn.close()
    return {
        "name": row["name"],
        "nodes": json.loads(row["nodes_json"]),
        "edges": json.loads(row["edges_json"]),
    }


@router.put("")
def save_topology(payload: TopologyPayload) -> Dict[str, Any]:
    """Save the user's modified topology to SQLite."""
    conn = get_connection()
    nodes = [n.model_dump() for n in payload.nodes]
    edges = [e.model_dump() for e in payload.edges]
    conn.execute(
        """
        UPDATE topologies
        SET name = ?, nodes_json = ?, edges_json = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
        """,
        (payload.name, json.dumps(nodes), json.dumps(edges)),
    )
    conn.commit()
    conn.close()
    return {"status": "saved", "name": payload.name, "nodes": nodes, "edges": edges}


@router.post("/reset")
def reset_topology(preset: str = "campus") -> Dict[str, Any]:
    """Reset the topology to a built-in preset ('campus', 'home', or 'mesh')."""
    selected = PRESET_TOPOLOGIES.get(preset, PRESET_TOPOLOGIES["campus"])
    conn = get_connection()
    conn.execute(
        """
        UPDATE topologies
        SET name = ?, nodes_json = ?, edges_json = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
        """,
        (selected["name"], json.dumps(selected["nodes"]), json.dumps(selected["edges"])),
    )
    conn.commit()
    conn.close()
    return selected


@router.post("/simulate")
def simulate_packet(req: PacketSimulationRequest) -> Dict[str, Any]:
    """Find the shortest path between two devices and generate hop-by-hop packet trace."""
    if req.source_id == req.dest_id:
        raise HTTPException(status_code=400, detail="Source and destination devices must be different.")

    conn = get_connection()
    row = conn.execute("SELECT nodes_json, edges_json FROM topologies WHERE id = 1").fetchone()
    conn.close()

    nodes: List[Dict[str, Any]] = json.loads(row["nodes_json"])
    edges: List[Dict[str, Any]] = json.loads(row["edges_json"])

    node_map = {n["id"]: n for n in nodes}
    if req.source_id not in node_map or req.dest_id not in node_map:
        raise HTTPException(status_code=404, detail="Source or destination device not found in saved topology.")

    # Build undirected adjacency list with edge metadata
    adj: Dict[str, List[Dict[str, Any]]] = {n["id"]: [] for n in nodes}
    for edge in edges:
        if edge["source"] in adj and edge["target"] in adj:
            adj[edge["source"]].append({"neighbor": edge["target"], "edge": edge})
            adj[edge["target"]].append({"neighbor": edge["source"], "edge": edge})

    # BFS shortest path
    queue = deque([[req.source_id]])
    visited = {req.source_id}
    found_path: List[str] = []

    while queue:
        path = queue.popleft()
        curr = path[-1]
        if curr == req.dest_id:
            found_path = path
            break
        for link in adj.get(curr, []):
            nxt = link["neighbor"]
            if nxt not in visited:
                visited.add(nxt)
                queue.append(path + [nxt])

    src_node = node_map[req.source_id]
    dst_node = node_map[req.dest_id]

    if not found_path:
        log_simulation(
            "topology",
            "packet_transfer",
            f"Unreachable: {src_node['label']} ({src_node['ip']}) -> {dst_node['label']} ({dst_node['ip']})",
            {"protocol": req.protocol, "reason": "No physical/logical path"},
            status="error",
        )
        return {
            "reachable": False,
            "source_ip": src_node["ip"],
            "dest_ip": dst_node["ip"],
            "protocol": req.protocol,
            "path": [],
            "edge_ids": [],
            "hops": [],
            "total_latency_ms": 0,
            "message": f"No connected route between {src_node['label']} and {dst_node['label']}. Connect devices with links first.",
        }

    # Build edge lookup and hop-by-hop explanation
    edge_lookup: Dict[tuple, Dict[str, Any]] = {}
    for edge in edges:
        edge_lookup[(edge["source"], edge["target"])] = edge
        edge_lookup[(edge["target"], edge["source"])] = edge

    hops = []
    edge_ids = []
    total_latency = 0.0
    ttl = 64

    for idx, node_id in enumerate(found_path):
        node = node_map[node_id]
        hop_latency = 0.0
        link_bw = "Local"
        if idx > 0:
            prev_id = found_path[idx - 1]
            edge = edge_lookup[(prev_id, node_id)]
            edge_ids.append(edge["id"])
            hop_latency = float(edge.get("latency_ms", 2.0))
            total_latency += hop_latency
            link_bw = edge.get("bandwidth", "1 Gbps")

        if idx == 0:
            action = f"Originates {req.protocol} packet ({req.payload_size_bytes} B) with Src IP {src_node['ip']} and Dst IP {dst_node['ip']}."
        elif idx == len(found_path) - 1:
            action = f"Receives {req.protocol} packet, strips L2/L3 headers, and delivers payload to local socket."
        elif node["type"] == "switch":
            action = f"Layer 2 Switch inspects destination MAC table and forwards frame across {link_bw} link without changing IPs."
        elif node["type"] == "router":
            ttl -= 1
            action = f"Layer 3 Router decrements TTL to {ttl}, checks routing table for {dst_node['ip']}, and rewrites Layer 2 MAC header."
        else:
            action = f"Relays packet toward next hop ({dst_node['ip']})."

        hops.append(
            {
                "step": idx + 1,
                "node_id": node_id,
                "label": node["label"],
                "type": node["type"],
                "ip": node["ip"],
                "mac": node["mac"],
                "ttl": ttl,
                "hop_latency_ms": round(hop_latency, 2),
                "bandwidth": link_bw,
                "action": action,
            }
        )

    total_latency = round(total_latency, 2)
    log_simulation(
        "topology",
        "packet_transfer",
        f"{src_node['label']} ({src_node['ip']}) -> {dst_node['label']} ({dst_node['ip']}) via {req.protocol}",
        {"hops": len(found_path) - 1, "latency_ms": total_latency, "protocol": req.protocol},
        status="success",
    )

    return {
        "reachable": True,
        "source_ip": src_node["ip"],
        "dest_ip": dst_node["ip"],
        "protocol": req.protocol,
        "payload_size_bytes": req.payload_size_bytes,
        "path": found_path,
        "edge_ids": edge_ids,
        "hops": hops,
        "total_latency_ms": total_latency,
        "message": f"Packet delivered in {len(found_path) - 1} hop(s) ({total_latency} ms).",
    }
