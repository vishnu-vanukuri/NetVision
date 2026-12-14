"""Module 5: Network Monitoring Dashboard simulated telemetry router."""

import math
import random
import time
from typing import Any, Dict, List
from fastapi import APIRouter, Query
from app.database import log_simulation

router = APIRouter(prefix="/api/monitoring", tags=["Network Monitoring"])

# In-memory rolling telemetry buffer seeded with realistic data
_START_TIME = time.time()
_SPIKE_MODE = "normal"  # normal | heavy_load | packet_loss


def _generate_sample(offset_sec: int = 0) -> Dict[str, Any]:
    now = time.time() - offset_sec
    wave = math.sin(now / 6.0)
    cos_wave = math.cos(now / 9.0)

    if _SPIKE_MODE == "heavy_load":
        download = round(max(120.0, 460.0 + wave * 90 + random.uniform(-25, 35)), 1)
        upload = round(max(40.0, 185.0 + cos_wave * 40 + random.uniform(-15, 20)), 1)
        bandwidth_util = round(min(98.0, max(72.0, 84.0 + wave * 9 + random.uniform(-3, 4))), 1)
        latency = round(max(18.0, 42.0 + wave * 12 + random.uniform(-4, 8)), 1)
        packet_loss = round(max(0.2, 1.4 + random.uniform(-0.3, 0.9)), 2)
        status = "Congested"
    elif _SPIKE_MODE == "packet_loss":
        download = round(max(25.0, 140.0 + wave * 35 + random.uniform(-20, 15)), 1)
        upload = round(max(12.0, 52.0 + cos_wave * 15 + random.uniform(-10, 10)), 1)
        bandwidth_util = round(max(20.0, 44.0 + wave * 10 + random.uniform(-4, 5)), 1)
        latency = round(max(45.0, 95.0 + wave * 25 + random.uniform(-10, 20)), 1)
        packet_loss = round(max(2.5, 6.8 + random.uniform(-1.5, 2.4)), 2)
        status = "Degraded"
    else:
        download = round(max(45.0, 245.0 + wave * 55 + random.uniform(-18, 22)), 1)
        upload = round(max(15.0, 78.0 + cos_wave * 20 + random.uniform(-8, 12)), 1)
        bandwidth_util = round(min(95.0, max(15.0, 38.0 + wave * 12 + random.uniform(-3, 4))), 1)
        latency = round(max(4.0, 14.5 + wave * 4 + random.uniform(-1.5, 2.5)), 1)
        packet_loss = round(max(0.0, 0.12 + random.uniform(-0.1, 0.25)), 2)
        status = "Healthy"

    packets_tx = int(1800 + upload * 14 + random.randint(-120, 180))
    packets_rx = int(2600 + download * 18 + random.randint(-150, 220))
    packets_dropped = max(0, int((packets_tx + packets_rx) * (packet_loss / 100.0)))

    ts_struct = time.localtime(now)
    return {
        "timestamp": time.strftime("%H:%M:%S", ts_struct),
        "download_mbps": download,
        "upload_mbps": upload,
        "bandwidth_utilization_pct": bandwidth_util,
        "latency_ms": latency,
        "jitter_ms": round(max(0.4, latency * 0.14 + random.uniform(0.1, 1.2)), 2),
        "packet_loss_pct": packet_loss,
        "packets_tx": packets_tx,
        "packets_rx": packets_rx,
        "packets_dropped": packets_dropped,
        "connection_status": status,
    }


@router.get("/metrics")
def get_monitoring_metrics(points: int = Query(default=16, ge=6, le=30)) -> Dict[str, Any]:
    """Return simulated time-series metrics, current snapshot, and interface statuses."""
    series: List[Dict[str, Any]] = [_generate_sample((points - 1 - i) * 2) for i in range(points)]
    current = series[-1]

    interfaces = [
        {
            "name": "eth0 (WAN Uplink)",
            "ip": "203.0.113.14",
            "speed": "1 Gbps Full-Duplex",
            "status": "UP" if _SPIKE_MODE != "packet_loss" else "DEGRADED",
            "rx_mbps": current["download_mbps"],
            "tx_mbps": current["upload_mbps"],
        },
        {
            "name": "eth1 (Campus LAN)",
            "ip": "192.168.1.1",
            "speed": "10 Gbps Full-Duplex",
            "status": "UP",
            "rx_mbps": round(current["download_mbps"] * 0.85, 1),
            "tx_mbps": round(current["upload_mbps"] * 0.9, 1),
        },
        {
            "name": "wlan0 (Student Wi-Fi)",
            "ip": "192.168.20.1",
            "speed": "866 Mbps Wi-Fi 6",
            "status": "UP" if _SPIKE_MODE == "normal" else "HIGH LOAD",
            "rx_mbps": round(current["download_mbps"] * 0.42, 1),
            "tx_mbps": round(current["upload_mbps"] * 0.38, 1),
        },
        {
            "name": "tun0 (Site-to-Site VPN)",
            "ip": "10.8.0.1",
            "speed": "500 Mbps WireGuard",
            "status": "UP",
            "rx_mbps": round(current["download_mbps"] * 0.25, 1),
            "tx_mbps": round(current["upload_mbps"] * 0.3, 1),
        },
    ]

    protocol_mix = [
        {"protocol": "HTTPS (443)", "share_pct": 54, "mbps": round(current["download_mbps"] * 0.54, 1)},
        {"protocol": "Video/QUIC", "share_pct": 24, "mbps": round(current["download_mbps"] * 0.24, 1)},
        {"protocol": "SSH/VPN", "share_pct": 12, "mbps": round(current["download_mbps"] * 0.12, 1)},
        {"protocol": "DNS/ICMP", "share_pct": 10, "mbps": round(current["download_mbps"] * 0.10, 1)},
    ]

    return {
        "mode": _SPIKE_MODE,
        "uptime_seconds": int(time.time() - _START_TIME) + 14820,
        "current": current,
        "series": series,
        "interfaces": interfaces,
        "protocol_mix": protocol_mix,
    }


@router.post("/mode")
def set_monitoring_mode(mode: str = Query(default="normal", pattern="^(normal|heavy_load|packet_loss)$")) -> Dict[str, Any]:
    """Switch simulated network condition (normal, heavy_load, packet_loss)."""
    global _SPIKE_MODE
    _SPIKE_MODE = mode
    log_simulation(
        "monitoring",
        "traffic_profile",
        f"Switched network profile to '{mode}'",
        {"mode": mode},
        status="warning" if mode != "normal" else "success",
    )
    return {"mode": _SPIKE_MODE, "message": f"Network telemetry profile updated to {mode}."}
