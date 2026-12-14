"""Module 8: Practical Networking Lab (Ping, Traceroute, DNS Lookup, TCP Handshake, Packet Delivery, Router & Switch)."""

import random
from typing import Any, Dict, List
from fastapi import APIRouter
from app.database import log_simulation
from app.models import (
    LabDnsLookupRequest,
    LabHandshakeRequest,
    LabPingRequest,
    LabRouterSwitchRequest,
    LabTracerouteRequest,
)

router = APIRouter(prefix="/api/lab", tags=["Practical Networking Lab"])


@router.post("/ping")
def run_ping(req: LabPingRequest) -> Dict[str, Any]:
    """Simulate ICMP Echo Request / Reply ping test."""
    target = req.target.strip()
    seed = sum(ord(c) for c in target)
    rng = random.Random(seed)
    resolved_ip = target if all(p.isdigit() for p in target.split(".")) and len(target.split(".")) == 4 else f"{(seed % 140) + 40}.{(seed * 3) % 220}.{(seed * 7) % 220}.{(seed % 200) + 10}"

    replies = []
    times = []
    for seq in range(1, req.count + 1):
        rtt = round(8.5 + (seed % 25) + rng.uniform(-1.8, 3.4), 2)
        times.append(rtt)
        replies.append(
            {
                "seq": seq,
                "bytes": 32,
                "ttl": 57,
                "time_ms": rtt,
                "line": f"Reply from {resolved_ip}: bytes=32 time={rtt}ms TTL=57",
            }
        )

    avg_ms = round(sum(times) / len(times), 2)
    log_simulation("lab", "ping", f"PING {target} ({req.count} packets, avg {avg_ms} ms)", {"target": target, "avg_ms": avg_ms})
    return {
        "command": f"ping -c {req.count} {target}",
        "target": target,
        "resolved_ip": resolved_ip,
        "replies": replies,
        "stats": {
            "transmitted": req.count,
            "received": req.count,
            "loss_pct": 0.0,
            "min_ms": min(times),
            "avg_ms": avg_ms,
            "max_ms": max(times),
        },
        "explanation": "Ping sends ICMP Echo Request packets and measures Round-Trip Time (RTT) when ICMP Echo Replies return.",
    }


@router.post("/traceroute")
def run_traceroute(req: LabTracerouteRequest) -> Dict[str, Any]:
    """Simulate hop-by-hop TTL expiration traceroute path."""
    target = req.target.strip()
    seed = sum(ord(c) for c in target)
    hops: List[Dict[str, Any]] = [
        {"hop": 1, "host": "gateway.campus.lan", "ip": "192.168.1.1", "rtt1": 1.1, "rtt2": 1.2, "rtt3": 1.0, "note": "Local Default Gateway (Router)"},
        {"hop": 2, "host": "core-sw-01.campus.net", "ip": "10.12.0.1", "rtt1": 3.4, "rtt2": 3.1, "rtt3": 3.6, "note": "Campus Core Distribution Router"},
        {"hop": 3, "host": "isp-edge-14.metro.net", "ip": "100.64.18.1", "rtt1": 9.8, "rtt2": 10.2, "rtt3": 9.5, "note": "ISP Aggregation Router"},
        {"hop": 4, "host": "ixp-peer-02.backbone.net", "ip": "198.32.160.44", "rtt1": 16.4, "rtt2": 15.9, "rtt3": 16.8, "note": "Internet Exchange Peering Node"},
        {"hop": 5, "host": target, "ip": f"{(seed % 150) + 30}.{(seed * 5) % 230}.12.{(seed % 200) + 5}", "rtt1": 21.3, "rtt2": 20.8, "rtt3": 21.5, "note": "Destination Host Reached"},
    ]
    log_simulation("lab", "traceroute", f"TRACEROUTE {target} (5 hops, 21.2 ms final)", {"target": target, "hops": len(hops)})
    return {
        "command": f"traceroute {target}",
        "target": target,
        "hops": hops,
        "explanation": "Traceroute sends packets starting with TTL=1, incrementing by 1 each round so each router replies with 'ICMP Time Exceeded' to reveal the full path.",
    }


@router.post("/dns-lookup")
def run_dns_lookup(req: LabDnsLookupRequest) -> Dict[str, Any]:
    """Simulate dig/nslookup diagnostic output."""
    domain = req.domain.strip().lower()
    seed = sum(ord(c) for c in domain)
    records_map = {
        "A": f"{(seed % 170) + 25}.{(seed * 3) % 230}.{(seed * 7) % 230}.{(seed % 240) + 2}",
        "AAAA": f"2606:4700:{seed % 9999:x}::{(seed * 3) % 9999:x}",
        "MX": f"10 mail.{domain}.",
        "NS": f"ns1.{domain}.",
    }
    value = records_map[req.record_type]
    log_simulation("lab", "dns_lookup", f"nslookup -type={req.record_type} {domain} -> {value}", {"domain": domain, "value": value})
    return {
        "command": f"dig {domain} {req.record_type}",
        "server": "1.1.1.1#53",
        "domain": domain,
        "record_type": req.record_type,
        "answer": value,
        "ttl": 300,
        "query_time_ms": 14,
        "explanation": f"Queried recursive resolver 1.1.1.1 on UDP port 53 for the {req.record_type} record of {domain}.",
    }


@router.post("/tcp-handshake")
def run_tcp_handshake(req: LabHandshakeRequest) -> Dict[str, Any]:
    """Simulate TCP 3-way handshake state machine."""
    steps = [
        {
            "step": 1,
            "packet": "SYN",
            "flags": "SYN=1, ACK=0",
            "seq": 1000,
            "ack": 0,
            "client_state": "SYN_SENT",
            "server_state": "LISTEN -> SYN_RCVD",
            "detail": f"{req.client_ip}:52410 sends SYN to {req.server_ip}:{req.port} with ISN=1000.",
        },
        {
            "step": 2,
            "packet": "SYN-ACK",
            "flags": "SYN=1, ACK=1",
            "seq": 5000,
            "ack": 1001,
            "client_state": "SYN_SENT",
            "server_state": "SYN_RCVD",
            "detail": f"{req.server_ip}:{req.port} acknowledges client (Ack=1001) and sends its own ISN=5000.",
        },
        {
            "step": 3,
            "packet": "ACK",
            "flags": "SYN=0, ACK=1",
            "seq": 1001,
            "ack": 5001,
            "client_state": "ESTABLISHED",
            "server_state": "ESTABLISHED",
            "detail": f"{req.client_ip} confirms server ISN (Ack=5001). Bidirectional TCP socket is now OPEN.",
        },
    ]
    log_simulation("lab", "tcp_handshake", f"TCP 3-Way Handshake {req.client_ip} <-> {req.server_ip}:{req.port}", {"port": req.port})
    return {"steps": steps, "explanation": "TCP uses SYN, SYN-ACK, and ACK to synchronize sequence numbers on both sides before transferring application data."}


@router.post("/router-switch")
def run_router_switch_demo(req: LabRouterSwitchRequest) -> Dict[str, Any]:
    """Demonstrate how a Switch (Layer 2 MAC table) and Router (Layer 3 IP routing + ARP) work together."""
    steps = [
        {
            "layer": "Host Check (Subnet Mask)",
            "device": f"Source PC ({req.source_ip})",
            "action": f"Compares {req.source_ip} and {req.dest_ip}. Different subnets -> packet must go to Default Gateway (192.168.1.1).",
        },
        {
            "layer": "Layer 2 Switching (MAC Table)",
            "device": "Access Switch-1",
            "action": f"Receives frame from Src MAC {req.source_mac} on Port Fa0/1. Looks up Gateway MAC 00:1A:2B:3C:4D:FE -> forwards out Trunk Port Gi0/1.",
        },
        {
            "layer": "Layer 3 Routing (Routing Table)",
            "device": "Core Router-1",
            "action": f"Strips Ethernet header, checks Routing Table for {req.dest_ip}/24, decrements TTL (64 -> 63), and selects outgoing interface eth1.",
        },
        {
            "layer": "ARP & Frame Rewrite",
            "device": "Core Router-1 -> Destination LAN",
            "action": f"Resolves MAC for {req.dest_ip} via ARP, builds a NEW Layer 2 Ethernet frame (preserving original Src/Dst IPs), and delivers packet.",
        },
    ]
    log_simulation("lab", "router_switch", f"L2/L3 delivery {req.source_ip} -> {req.dest_ip}", {"source": req.source_ip, "dest": req.dest_ip})
    return {
        "steps": steps,
        "summary": "Key Rule: IP addresses stay the same end-to-end (Layer 3), while MAC addresses change at every router hop (Layer 2).",
    }
