"""SQLite database management and initial seed data for NetVision."""

import json
import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List

DB_PATH = Path(os.environ.get("NETVISION_DB_PATH", str(Path(__file__).resolve().parent.parent / "netvision.db")))


def get_connection() -> sqlite3.Connection:
    """Return a configured SQLite connection with row factory."""
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


DEFAULT_TOPOLOGY_NODES: List[Dict[str, Any]] = [
    {
        "id": "pc-1",
        "type": "pc",
        "label": "Student PC-1",
        "ip": "192.168.1.10",
        "mac": "00:1A:2B:3C:4D:01",
        "subnet": "255.255.255.0",
        "gateway": "192.168.1.1",
        "x": 80,
        "y": 110,
    },
    {
        "id": "pc-2",
        "type": "pc",
        "label": "Student PC-2",
        "ip": "192.168.1.11",
        "mac": "00:1A:2B:3C:4D:02",
        "subnet": "255.255.255.0",
        "gateway": "192.168.1.1",
        "x": 80,
        "y": 310,
    },
    {
        "id": "sw-1",
        "type": "switch",
        "label": "Access Switch-1",
        "ip": "192.168.1.2",
        "mac": "00:1A:2B:3C:4D:10",
        "subnet": "255.255.255.0",
        "gateway": "192.168.1.1",
        "x": 310,
        "y": 210,
    },
    {
        "id": "rtr-1",
        "type": "router",
        "label": "Core Router-1",
        "ip": "192.168.1.1",
        "mac": "00:1A:2B:3C:4D:FE",
        "subnet": "255.255.255.0",
        "gateway": "10.0.0.1",
        "x": 540,
        "y": 210,
    },
    {
        "id": "srv-1",
        "type": "server",
        "label": "Web & DNS Server",
        "ip": "10.0.0.50",
        "mac": "00:1A:2B:3C:4D:99",
        "subnet": "255.255.255.0",
        "gateway": "10.0.0.1",
        "x": 790,
        "y": 130,
    },
    {
        "id": "srv-2",
        "type": "server",
        "label": "File Server",
        "ip": "10.0.0.60",
        "mac": "00:1A:2B:3C:4D:88",
        "subnet": "255.255.255.0",
        "gateway": "10.0.0.1",
        "x": 790,
        "y": 300,
    },
]

DEFAULT_TOPOLOGY_EDGES: List[Dict[str, Any]] = [
    {"id": "e-pc1-sw1", "source": "pc-1", "target": "sw-1", "bandwidth": "1 Gbps", "latency_ms": 1.2},
    {"id": "e-pc2-sw1", "source": "pc-2", "target": "sw-1", "bandwidth": "1 Gbps", "latency_ms": 1.4},
    {"id": "e-sw1-rtr1", "source": "sw-1", "target": "rtr-1", "bandwidth": "10 Gbps", "latency_ms": 2.1},
    {"id": "e-rtr1-srv1", "source": "rtr-1", "target": "srv-1", "bandwidth": "10 Gbps", "latency_ms": 8.5},
    {"id": "e-rtr1-srv2", "source": "rtr-1", "target": "srv-2", "bandwidth": "10 Gbps", "latency_ms": 9.2},
]

DEFAULT_FIREWALL_RULES: List[Dict[str, Any]] = [
    {
        "priority": 10,
        "name": "Allow HTTPS Web Traffic",
        "action": "ALLOW",
        "protocol": "TCP",
        "source_ip": "ANY",
        "dest_port": "443",
        "enabled": 1,
        "description": "Permits encrypted web traffic over TLS/HTTPS.",
    },
    {
        "priority": 20,
        "name": "Allow DNS Queries",
        "action": "ALLOW",
        "protocol": "UDP",
        "source_ip": "192.168.1.0/24",
        "dest_port": "53",
        "enabled": 1,
        "description": "Allows internal LAN clients to resolve domain names.",
    },
    {
        "priority": 30,
        "name": "Block Insecure Telnet",
        "action": "DENY",
        "protocol": "TCP",
        "source_ip": "ANY",
        "dest_port": "23",
        "enabled": 1,
        "description": "Blocks plaintext Telnet remote shell connections.",
    },
    {
        "priority": 40,
        "name": "Allow SSH From Admin Subnet",
        "action": "ALLOW",
        "protocol": "TCP",
        "source_ip": "192.168.1.0/24",
        "dest_port": "22",
        "enabled": 1,
        "description": "Allows encrypted SSH administration from local subnet.",
    },
    {
        "priority": 50,
        "name": "Block Untrusted SMB",
        "action": "DENY",
        "protocol": "TCP",
        "source_ip": "ANY",
        "dest_port": "445",
        "enabled": 1,
        "description": "Prevents external SMB lateral movement and ransomware.",
    },
]


def init_db() -> None:
    """Create tables and seed default state if empty."""
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_preferences (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            theme TEXT NOT NULL DEFAULT 'dark',
            active_module TEXT NOT NULL DEFAULT 'overview',
            completed_modules TEXT NOT NULL DEFAULT '[]',
            quiz_best_score INTEGER NOT NULL DEFAULT 0,
            quiz_attempts INTEGER NOT NULL DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS topologies (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            name TEXT NOT NULL,
            nodes_json TEXT NOT NULL,
            edges_json TEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS simulation_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            module TEXT NOT NULL,
            action TEXT NOT NULL,
            summary TEXT NOT NULL,
            details_json TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'success',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS firewall_rules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            priority INTEGER NOT NULL,
            name TEXT NOT NULL,
            action TEXT NOT NULL,
            protocol TEXT NOT NULL,
            source_ip TEXT NOT NULL,
            dest_port TEXT NOT NULL,
            enabled INTEGER NOT NULL DEFAULT 1,
            description TEXT NOT NULL DEFAULT ''
        )
        """
    )

    # Seed user preferences
    cur.execute("SELECT COUNT(*) FROM user_preferences")
    if cur.fetchone()[0] == 0:
        cur.execute(
            """
            INSERT INTO user_preferences (id, theme, active_module, completed_modules, quiz_best_score, quiz_attempts)
            VALUES (1, 'dark', 'overview', '[]', 0, 0)
            """
        )

    # Seed default topology
    cur.execute("SELECT COUNT(*) FROM topologies")
    if cur.fetchone()[0] == 0:
        cur.execute(
            """
            INSERT INTO topologies (id, name, nodes_json, edges_json)
            VALUES (1, 'Campus LAN to Server Farm', ?, ?)
            """,
            (json.dumps(DEFAULT_TOPOLOGY_NODES), json.dumps(DEFAULT_TOPOLOGY_EDGES)),
        )

    # Seed default firewall rules
    cur.execute("SELECT COUNT(*) FROM firewall_rules")
    if cur.fetchone()[0] == 0:
        for rule in DEFAULT_FIREWALL_RULES:
            cur.execute(
                """
                INSERT INTO firewall_rules (priority, name, action, protocol, source_ip, dest_port, enabled, description)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    rule["priority"],
                    rule["name"],
                    rule["action"],
                    rule["protocol"],
                    rule["source_ip"],
                    rule["dest_port"],
                    rule["enabled"],
                    rule["description"],
                ),
            )

    # Seed initial simulation history sample if empty
    cur.execute("SELECT COUNT(*) FROM simulation_history")
    if cur.fetchone()[0] == 0:
        sample_history = [
            (
                "topology",
                "packet_transfer",
                "Student PC-1 (192.168.1.10) -> Web & DNS Server (10.0.0.50)",
                json.dumps({"protocol": "HTTPS", "hops": 3, "rtt_ms": 11.8}),
                "success",
            ),
            (
                "lab",
                "ping",
                "PING 8.8.8.8 (4 packets, 0% loss, avg 14.2 ms)",
                json.dumps({"target": "8.8.8.8", "avg_ms": 14.2}),
                "success",
            ),
        ]
        cur.executemany(
            """
            INSERT INTO simulation_history (module, action, summary, details_json, status)
            VALUES (?, ?, ?, ?, ?)
            """,
            sample_history,
        )

    conn.commit()
    conn.close()


def log_simulation(
    module: str,
    action: str,
    summary: str,
    details: Dict[str, Any],
    status: str = "success",
) -> None:
    """Persist a simulation event into SQLite history."""
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO simulation_history (module, action, summary, details_json, status)
        VALUES (?, ?, ?, ?, ?)
        """,
        (module, action, summary, json.dumps(details), status),
    )
    conn.commit()
    conn.close()
