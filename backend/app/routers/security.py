"""Module 7: Network Security (Firewall rules, packet filtering, VPN/HTTPS/Auth) router."""

import ipaddress
from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException
from app.database import DEFAULT_FIREWALL_RULES, get_connection, log_simulation
from app.models import FirewallPacketTestRequest, FirewallRuleCreate

router = APIRouter(prefix="/api/security", tags=["Network Security"])


def _ip_matches(packet_ip: str, rule_ip: str) -> bool:
    if rule_ip.upper() == "ANY":
        return True
    try:
        if "/" in rule_ip:
            return ipaddress.IPv4Address(packet_ip) in ipaddress.IPv4Network(rule_ip, strict=False)
        return ipaddress.IPv4Address(packet_ip) == ipaddress.IPv4Address(rule_ip)
    except ValueError:
        return packet_ip == rule_ip


def _port_matches(packet_port: int, rule_port: str) -> bool:
    if rule_port.upper() == "ANY":
        return True
    return str(packet_port) == rule_port.strip()


@router.get("/firewall/rules")
def list_firewall_rules() -> Dict[str, Any]:
    """Return ordered firewall rules from SQLite."""
    conn = get_connection()
    rows = conn.execute("SELECT * FROM firewall_rules ORDER BY priority ASC, id ASC").fetchall()
    conn.close()
    return {"rules": [dict(r) for r in rows]}


@router.post("/firewall/rules")
def create_firewall_rule(rule: FirewallRuleCreate) -> Dict[str, Any]:
    """Create a new firewall packet-filtering rule."""
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO firewall_rules (priority, name, action, protocol, source_ip, dest_port, enabled, description)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?)
        """,
        (rule.priority, rule.name, rule.action, rule.protocol, rule.source_ip, rule.dest_port, rule.description),
    )
    conn.commit()
    new_id = cur.lastrowid
    row = conn.execute("SELECT * FROM firewall_rules WHERE id = ?", (new_id,)).fetchone()
    conn.close()
    return {"rule": dict(row)}


@router.patch("/firewall/rules/{rule_id}/toggle")
def toggle_firewall_rule(rule_id: int) -> Dict[str, Any]:
    """Enable or disable a firewall rule."""
    conn = get_connection()
    row = conn.execute("SELECT * FROM firewall_rules WHERE id = ?", (rule_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Firewall rule not found.")
    new_state = 0 if row["enabled"] else 1
    conn.execute("UPDATE firewall_rules SET enabled = ? WHERE id = ?", (new_state, rule_id))
    conn.commit()
    updated = conn.execute("SELECT * FROM firewall_rules WHERE id = ?", (rule_id,)).fetchone()
    conn.close()
    return {"rule": dict(updated)}


@router.delete("/firewall/rules/{rule_id}")
def delete_firewall_rule(rule_id: int) -> Dict[str, str]:
    """Delete a firewall rule."""
    conn = get_connection()
    cur = conn.execute("DELETE FROM firewall_rules WHERE id = ?", (rule_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Firewall rule not found.")
    return {"status": "deleted"}


@router.post("/firewall/reset")
def reset_firewall_rules() -> Dict[str, Any]:
    """Restore default educational firewall rules."""
    conn = get_connection()
    conn.execute("DELETE FROM firewall_rules")
    for rule in DEFAULT_FIREWALL_RULES:
        conn.execute(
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
    conn.commit()
    rows = conn.execute("SELECT * FROM firewall_rules ORDER BY priority ASC").fetchall()
    conn.close()
    return {"rules": [dict(r) for r in rows]}


@router.post("/firewall/test")
def test_firewall_packet(packet: FirewallPacketTestRequest) -> Dict[str, Any]:
    """Evaluate a simulated packet top-down against active firewall rules."""
    try:
        ipaddress.IPv4Address(packet.source_ip)
        ipaddress.IPv4Address(packet.dest_ip)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid IPv4 address: {exc}")

    conn = get_connection()
    rules = [dict(r) for r in conn.execute("SELECT * FROM firewall_rules ORDER BY priority ASC, id ASC").fetchall()]
    conn.close()

    trace: List[Dict[str, Any]] = []
    matched_rule = None

    for r in rules:
        if not r["enabled"]:
            trace.append({"rule_id": r["id"], "priority": r["priority"], "name": r["name"], "result": "SKIPPED (Disabled)"})
            continue
        proto_ok = r["protocol"] == "ANY" or r["protocol"] == packet.protocol
        ip_ok = _ip_matches(packet.source_ip, r["source_ip"])
        port_ok = True if packet.protocol == "ICMP" and r["dest_port"].upper() == "ANY" else _port_matches(packet.dest_port, r["dest_port"])

        if proto_ok and ip_ok and port_ok:
            matched_rule = r
            trace.append({"rule_id": r["id"], "priority": r["priority"], "name": r["name"], "result": f"MATCH -> {r['action']}"})
            break
        else:
            trace.append({"rule_id": r["id"], "priority": r["priority"], "name": r["name"], "result": "NO MATCH"})

    decision = matched_rule["action"] if matched_rule else "DENY"
    reason = (
        f"Matched Rule #{matched_rule['priority']} ({matched_rule['name']})."
        if matched_rule
        else "No explicit rule matched -> Default Implicit DENY (Zero Trust policy)."
    )

    log_simulation(
        "security",
        "firewall_test",
        f"{packet.protocol} {packet.source_ip} -> {packet.dest_ip}:{packet.dest_port} => {decision}",
        {"decision": decision, "reason": reason},
        status="success" if decision == "ALLOW" else "warning",
    )

    return {
        "decision": decision,
        "matched_rule": matched_rule,
        "reason": reason,
        "evaluation_trace": trace,
    }


@router.get("/concepts")
def get_security_concepts() -> Dict[str, Any]:
    """Return educational material for VPN, HTTPS, Encryption, Authentication, and Secure vs Insecure comparisons."""
    return {
        "pillars": [
            {
                "id": "firewall",
                "title": "Firewall & Packet Filtering",
                "summary": "Inspects incoming and outgoing packets against ordered ACL rules (IP, port, protocol, state) to allow safe traffic and drop threats.",
                "key_points": ["Stateless vs Stateful inspection", "Implicit Deny at bottom of rule chain", "Protects ports like 23 (Telnet) & 445 (SMB)"],
            },
            {
                "id": "https",
                "title": "HTTPS & TLS Encryption",
                "summary": "Wraps HTTP inside Transport Layer Security (TLS) using asymmetric certificates for key exchange and symmetric AES/ChaCha20 for speed.",
                "key_points": ["Confidentiality: eavesdroppers see ciphertext", "Integrity: tampering breaks HMAC/AEAD tag", "Authenticity: X.509 certificate verifies server identity"],
            },
            {
                "id": "vpn",
                "title": "VPN (Virtual Private Network)",
                "summary": "Creates an encrypted tunnel over untrusted public Wi-Fi or the internet using IPsec or WireGuard, masking your real IP and protecting payloads.",
                "key_points": ["Encapsulates packets inside encrypted outer IP packets", "Secures remote students/workers accessing campus/corporate LANs", "Prevents ISP & cafe Wi-Fi sniffing"],
            },
            {
                "id": "auth",
                "title": "Authentication & Access Control",
                "summary": "Verifies who you are (passwords, SSH keys, MFA tokens, digital certificates) before granting network or service access.",
                "key_points": ["Something you know (Password)", "Something you have (Authenticator/YubiKey)", "Zero Trust: Never trust, always verify"],
            },
        ],
        "comparisons": [
            {
                "scenario": "Web Login",
                "insecure": {"protocol": "HTTP (Port 80)", "payload": "POST /login user=alice&pass=MySecret123", "risk": "Plaintext visible to any packet sniffer on Wi-Fi."},
                "secure": {"protocol": "HTTPS / TLS 1.3 (Port 443)", "payload": "17 03 03 00 4a 8f 9c 2b e1 ... (AES-GCM Encrypted)", "benefit": "Confidentiality, integrity, and verified server certificate."},
            },
            {
                "scenario": "Remote Server Shell",
                "insecure": {"protocol": "Telnet (Port 23)", "payload": "login: admin | password: root123 (raw ASCII)", "risk": "Keystrokes & credentials transmitted unencrypted."},
                "secure": {"protocol": "SSH (Port 22)", "payload": "SSH-2.0-OpenSSH | Ed25519 Key Exchange + Encrypted Channel", "benefit": "Public-key authentication + encrypted terminal session."},
            },
            {
                "scenario": "File Transfer",
                "insecure": {"protocol": "FTP (Port 21)", "payload": "USER student / PASS lab2026", "risk": "Credentials and transferred files sent in cleartext."},
                "secure": {"protocol": "SFTP / FTPS (Port 22 / 990)", "payload": "Encrypted SSH subsystem file stream", "benefit": "Both login and file bytes are fully encrypted."},
            },
        ],
    }
