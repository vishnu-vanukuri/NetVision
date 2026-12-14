"""Modules 2 (OSI), 3 (TCP/UDP), 4 (IP/Subnetting), and 6 (DNS/DHCP) endpoints."""

import ipaddress
import random
from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException
from app.database import log_simulation
from app.models import (
    DhcpSimulationRequest,
    DnsSimulationRequest,
    SubnetCalculationRequest,
    SubnetCheckAnswerRequest,
    TcpUdpSimulationRequest,
)

router = APIRouter(prefix="/api/networking", tags=["Core Networking Modules"])

OSI_LAYERS: List[Dict[str, Any]] = [
    {
        "layer": 7,
        "name": "Application",
        "pdu": "Data",
        "function": "Provides network services directly to end-user software applications.",
        "protocols": ["HTTP/HTTPS", "DNS", "DHCP", "SMTP", "FTP", "SSH"],
        "devices": ["Web Browser", "Email Client", "API Server"],
        "real_world_example": "Opening https://university.edu in Chrome sends an HTTP GET request.",
        "encapsulation_header": "HTTP GET /index.html | Host: university.edu",
    },
    {
        "layer": 6,
        "name": "Presentation",
        "pdu": "Data",
        "function": "Translates, encrypts, and compresses data so both systems understand it.",
        "protocols": ["TLS/SSL", "JPEG", "JSON", "UTF-8", "GZIP"],
        "devices": ["TLS Proxy", "Application Codec"],
        "real_world_example": "TLS encrypts your password and compresses the JSON payload with GZIP.",
        "encapsulation_header": "TLS 1.3 Ciphertext + UTF-8/GZIP Encoding",
    },
    {
        "layer": 5,
        "name": "Session",
        "pdu": "Data",
        "function": "Establishes, maintains, synchronizes, and terminates communication sessions.",
        "protocols": ["NetBIOS", "RPC", "SIP", "TLS Session ID"],
        "devices": ["Session Border Controller", "Auth Gateway"],
        "real_world_example": "Keeping your video call or bank login session active without re-authenticating every packet.",
        "encapsulation_header": "Session-ID: 0x9A4F | Sync Checkpoint #12",
    },
    {
        "layer": 4,
        "name": "Transport",
        "pdu": "Segment (TCP) / Datagram (UDP)",
        "function": "Manages end-to-end delivery, ports, segmentation, error recovery, and flow control.",
        "protocols": ["TCP", "UDP", "QUIC"],
        "devices": ["Load Balancer", "Stateful Firewall"],
        "real_world_example": "TCP breaks a 5 MB PDF into numbered segments for port 443 and requests retransmission if one drops.",
        "encapsulation_header": "TCP SrcPort: 54321 | DstPort: 443 | Seq: 1001 | Ack: 500",
    },
    {
        "layer": 3,
        "name": "Network",
        "pdu": "Packet",
        "function": "Handles logical addressing (IP) and determines the best path across networks.",
        "protocols": ["IPv4", "IPv6", "ICMP", "OSPF", "BGP"],
        "devices": ["Router", "Layer 3 Switch"],
        "real_world_example": "A router inspects Destination IP 93.184.216.34 and forwards the packet toward the ISP gateway.",
        "encapsulation_header": "IPv4 Src: 192.168.1.10 | Dst: 93.184.216.34 | TTL: 64",
    },
    {
        "layer": 2,
        "name": "Data Link",
        "pdu": "Frame",
        "function": "Provides node-to-node delivery on the same LAN using MAC addresses and error detection.",
        "protocols": ["Ethernet (802.3)", "Wi-Fi (802.11)", "ARP", "VLAN (802.1Q)"],
        "devices": ["Switch", "NIC", "Wireless AP"],
        "real_world_example": "Your switch reads the destination MAC address and forwards the Ethernet frame out port 4.",
        "encapsulation_header": "Eth SrcMAC: 00:1A:2B:3C:4D:01 | DstMAC: 00:1A:2B:3C:4D:FE | FCS",
    },
    {
        "layer": 1,
        "name": "Physical",
        "pdu": "Bits",
        "function": "Transmits raw 0s and 1s as electrical pulses, light waves, or radio signals.",
        "protocols": ["1000BASE-T", "Fiber Optics", "RF (2.4/5 GHz)", "USB"],
        "devices": ["Cat6 Cable", "Fiber Patch", "Hub", "Repeater", "Radio Antenna"],
        "real_world_example": "Voltage pulses travel across Cat6 copper cable or laser flashes through fiber optic glass.",
        "encapsulation_header": "01001000 01010100 01010100 01010000 ... (Electrical / Light / RF)",
    },
]


@router.get("/osi-layers")
def get_osi_layers() -> Dict[str, Any]:
    """Return all 7 OSI layers with educational metadata."""
    return {"layers": OSI_LAYERS}


@router.post("/tcp-udp/simulate")
def simulate_tcp_udp(req: TcpUdpSimulationRequest) -> Dict[str, Any]:
    """Simulate TCP reliable ordered transmission vs UDP fast connectionless transmission."""
    scenario_meta = {
        "web_browsing": {"label": "Web Browsing (HTTPS)", "recommended": "TCP", "port": 443, "payload": "HTML/CSS/JSON Page"},
        "file_transfer": {"label": "File Transfer (SFTP/FTP)", "recommended": "TCP", "port": 22, "payload": "Firmware.zip Chunk"},
        "video_streaming": {"label": "Live Video Streaming", "recommended": "UDP", "port": 5004, "payload": "H.264 Video Frame"},
        "online_gaming": {"label": "Online Multiplayer Gaming", "recommended": "UDP", "port": 27015, "payload": "Player Position State"},
    }[req.scenario]

    events: List[Dict[str, Any]] = []
    rng = random.Random(42 + req.packet_count + req.drop_rate_percent + (1 if req.protocol == "TCP" else 2))

    step = 1
    if req.protocol == "TCP":
        events.extend(
            [
                {"step": step, "phase": "Handshake", "direction": "client->server", "label": "SYN (Seq=100)", "status": "delivered", "latency_ms": 12.0, "detail": "Client requests a reliable connection."},
                {"step": step + 1, "phase": "Handshake", "direction": "server->client", "label": "SYN-ACK (Seq=300, Ack=101)", "status": "delivered", "latency_ms": 13.0, "detail": "Server acknowledges and sends its initial sequence number."},
                {"step": step + 2, "phase": "Handshake", "direction": "client->server", "label": "ACK (Ack=301)", "status": "delivered", "latency_ms": 11.5, "detail": "Connection ESTABLISHED. Data transfer begins."},
            ]
        )
        step += 3

        delivered_count = 0
        retransmissions = 0
        total_time = 36.5

        for i in range(1, req.packet_count + 1):
            seq = 101 + (i - 1) * 1400
            dropped = rng.randint(1, 100) <= req.drop_rate_percent
            if dropped:
                retransmissions += 1
                events.append(
                    {
                        "step": step,
                        "phase": "Data",
                        "direction": "client->server",
                        "label": f"DATA #{i} (Seq={seq})",
                        "status": "dropped",
                        "latency_ms": 40.0,
                        "detail": f"Packet #{i} lost in transit! Sender waits for RTO timeout.",
                    }
                )
                step += 1
                events.append(
                    {
                        "step": step,
                        "phase": "Retransmit",
                        "direction": "client->server",
                        "label": f"RETRANSMIT #{i} (Seq={seq})",
                        "status": "retransmitted",
                        "latency_ms": 14.0,
                        "detail": f"TCP automatically resends missing segment #{i}.",
                    }
                )
                step += 1
                events.append(
                    {
                        "step": step,
                        "phase": "ACK",
                        "direction": "server->client",
                        "label": f"ACK #{i} (Ack={seq + 1400})",
                        "status": "ack",
                        "latency_ms": 11.0,
                        "detail": f"Receiver confirms segment #{i} arrived in order.",
                    }
                )
                step += 1
                total_time += 65.0
            else:
                events.append(
                    {
                        "step": step,
                        "phase": "Data",
                        "direction": "client->server",
                        "label": f"DATA #{i} (Seq={seq})",
                        "status": "delivered",
                        "latency_ms": 12.5,
                        "detail": f"Delivered {scenario_meta['payload']} segment #{i}.",
                    }
                )
                step += 1
                events.append(
                    {
                        "step": step,
                        "phase": "ACK",
                        "direction": "server->client",
                        "label": f"ACK #{i} (Ack={seq + 1400})",
                        "status": "ack",
                        "latency_ms": 10.5,
                        "detail": f"Server acknowledges receipt of segment #{i}.",
                    }
                )
                step += 1
                total_time += 23.0
            delivered_count += 1

        events.append(
            {
                "step": step,
                "phase": "Teardown",
                "direction": "client->server",
                "label": "FIN / ACK",
                "status": "delivered",
                "latency_ms": 11.0,
                "detail": "Graceful connection close after 100% data integrity verified.",
            }
        )
        total_time += 11.0

        summary = {
            "protocol": "TCP",
            "scenario": scenario_meta,
            "connection_oriented": True,
            "overhead_bytes": 20,
            "packets_sent": req.packet_count + retransmissions,
            "packets_delivered": delivered_count,
            "packets_lost": 0,
            "retransmissions": retransmissions,
            "delivery_rate_pct": 100.0,
            "total_time_ms": round(total_time, 1),
            "takeaway": "TCP guarantees 100% ordered delivery via 3-way handshake, sequence numbers, ACKs, and retransmission—at the cost of higher latency.",
        }
    else:
        delivered_count = 0
        lost_count = 0
        total_time = 0.0
        for i in range(1, req.packet_count + 1):
            dropped = rng.randint(1, 100) <= req.drop_rate_percent
            if dropped:
                lost_count += 1
                events.append(
                    {
                        "step": step,
                        "phase": "Stream",
                        "direction": "client->server",
                        "label": f"DGRAM #{i} (Port {scenario_meta['port']})",
                        "status": "dropped",
                        "latency_ms": 8.0,
                        "detail": f"Datagram #{i} dropped. UDP does NOT pause or retransmit—stream keeps moving!",
                    }
                )
            else:
                delivered_count += 1
                events.append(
                    {
                        "step": step,
                        "phase": "Stream",
                        "direction": "client->server",
                        "label": f"DGRAM #{i} (Port {scenario_meta['port']})",
                        "status": "delivered",
                        "latency_ms": 8.0,
                        "detail": f"Fast 8-byte header delivery of {scenario_meta['payload']} #{i} with zero ACK wait.",
                    }
                )
            total_time += 8.0
            step += 1

        delivery_rate = round((delivered_count / req.packet_count) * 100.0, 1)
        summary = {
            "protocol": "UDP",
            "scenario": scenario_meta,
            "connection_oriented": False,
            "overhead_bytes": 8,
            "packets_sent": req.packet_count,
            "packets_delivered": delivered_count,
            "packets_lost": lost_count,
            "retransmissions": 0,
            "delivery_rate_pct": delivery_rate,
            "total_time_ms": round(total_time, 1),
            "takeaway": "UDP skips handshakes and ACKs for ultra-low latency and minimal 8-byte headers—ideal when fresh real-time frames matter more than a rare lost packet.",
        }

    log_simulation(
        "tcp_udp",
        f"{req.protocol.lower()}_simulation",
        f"{req.protocol} simulation for {scenario_meta['label']} ({summary['delivery_rate_pct']}% delivered, {summary['total_time_ms']} ms)",
        summary,
        status="success",
    )
    return {"summary": summary, "events": events}


def _classify_ip(ip_obj: ipaddress.IPv4Address) -> Dict[str, Any]:
    first_octet = int(str(ip_obj).split(".")[0])
    if first_octet < 128:
        ip_class = "Class A"
    elif first_octet < 192:
        ip_class = "Class B"
    elif first_octet < 224:
        ip_class = "Class C"
    elif first_octet < 240:
        ip_class = "Class D (Multicast)"
    else:
        ip_class = "Class E (Experimental)"

    scope = "Private (RFC 1918)" if ip_obj.is_private else ("Loopback" if ip_obj.is_loopback else "Public (Internet Routable)")
    return {"ip_class": ip_class, "scope": scope, "is_private": ip_obj.is_private}


@router.post("/subnet/calculate")
def calculate_subnet(req: SubnetCalculationRequest) -> Dict[str, Any]:
    """Calculate IPv4 network, broadcast, usable host range, wildcard mask, and binary breakdown."""
    try:
        interface = ipaddress.IPv4Interface(f"{req.ip_address.strip()}/{req.cidr}")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid IPv4 address or CIDR: {exc}")

    network = interface.network
    net_addr = str(network.network_address)
    bcast_addr = str(network.broadcast_address)
    netmask = str(network.netmask)
    wildcard = str(network.hostmask)
    total_ips = network.num_addresses

    if req.cidr == 32:
        usable_hosts = 1
        first_usable = net_addr
        last_usable = net_addr
    elif req.cidr == 31:
        usable_hosts = 2
        first_usable = net_addr
        last_usable = bcast_addr
    else:
        usable_hosts = max(0, total_ips - 2)
        first_usable = str(ipaddress.IPv4Address(int(network.network_address) + 1))
        last_usable = str(ipaddress.IPv4Address(int(network.broadcast_address) - 1))

    ip_binary = ".".join(f"{int(octet):08b}" for octet in str(interface.ip).split("."))
    mask_binary = ".".join(f"{int(octet):08b}" for octet in netmask.split("."))
    classification = _classify_ip(interface.ip)

    result = {
        "input": f"{interface.ip}/{req.cidr}",
        "ip_address": str(interface.ip),
        "cidr": req.cidr,
        "subnet_mask": netmask,
        "wildcard_mask": wildcard,
        "network_address": net_addr,
        "broadcast_address": bcast_addr,
        "first_usable": first_usable,
        "last_usable": last_usable,
        "usable_range": f"{first_usable} - {last_usable}",
        "total_addresses": total_ips,
        "usable_hosts": usable_hosts,
        "ip_binary": ip_binary,
        "mask_binary": mask_binary,
        "ip_class": classification["ip_class"],
        "scope": classification["scope"],
    }

    log_simulation(
        "subnetting",
        "calculate",
        f"Subnet {interface.ip}/{req.cidr} -> Network {net_addr}, {usable_hosts} usable hosts",
        result,
        status="success",
    )
    return result


@router.post("/subnet/check-practice")
def check_subnet_practice(req: SubnetCheckAnswerRequest) -> Dict[str, Any]:
    """Validate a student's manual subnetting calculation against exact IPv4 math."""
    try:
        network = ipaddress.IPv4Network(f"{req.ip_address.strip()}/{req.cidr}", strict=False)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid practice problem IP/CIDR: {exc}")

    expected_net = str(network.network_address)
    expected_bcast = str(network.broadcast_address)
    expected_hosts = max(0, network.num_addresses - 2)

    net_ok = req.network_address.strip() == expected_net
    bcast_ok = req.broadcast_address.strip() == expected_bcast
    hosts_ok = req.usable_hosts == expected_hosts

    return {
        "correct": net_ok and bcast_ok and hosts_ok,
        "checks": {
            "network_address": {"passed": net_ok, "expected": expected_net, "submitted": req.network_address.strip()},
            "broadcast_address": {"passed": bcast_ok, "expected": expected_bcast, "submitted": req.broadcast_address.strip()},
            "usable_hosts": {"passed": hosts_ok, "expected": expected_hosts, "submitted": req.usable_hosts},
        },
    }


@router.get("/ip-reference")
def get_ip_reference() -> Dict[str, Any]:
    """Return IPv4 vs IPv6 comparison and Private vs Public IP examples."""
    return {
        "ipv4_vs_ipv6": [
            {"feature": "Address Length", "ipv4": "32 bits (4 bytes)", "ipv6": "128 bits (16 bytes)"},
            {"feature": "Notation", "ipv4": "Dotted decimal (192.168.1.1)", "ipv6": "Hexadecimal colons (2001:0db8::1)"},
            {"feature": "Total Addresses", "ipv4": "~4.3 billion (2^32)", "ipv6": "~340 undecillion (2^128)"},
            {"feature": "NAT Needed?", "ipv4": "Yes, heavily used due to exhaustion", "ipv6": "No, every device can have a global IP"},
            {"feature": "Configuration", "ipv4": "Manual or DHCP", "ipv6": "SLAAC (auto-config) or DHCPv6"},
            {"feature": "Header Complexity", "ipv4": "Variable (20-60 bytes), checksum included", "ipv6": "Fixed 40 bytes, streamlined for routers"},
        ],
        "private_ranges": [
            {"range": "10.0.0.0/8", "span": "10.0.0.0 - 10.255.255.255", "use_case": "Large enterprises, cloud VPCs"},
            {"range": "172.16.0.0/12", "span": "172.16.0.0 - 172.31.255.255", "use_case": "Medium corporate & Docker bridge networks"},
            {"range": "192.168.0.0/16", "span": "192.168.0.0 - 192.168.255.255", "use_case": "Home routers, small offices, campus labs"},
        ],
        "public_examples": [
            {"ip": "8.8.8.8", "owner": "Google Public DNS", "purpose": "Global recursive DNS resolver"},
            {"ip": "1.1.1.1", "owner": "Cloudflare", "purpose": "Privacy-first DNS resolver"},
            {"ip": "93.184.216.34", "owner": "IANA / Edgecast", "purpose": "example.com web server"},
        ],
    }


@router.post("/dns/simulate")
def simulate_dns(req: DnsSimulationRequest) -> Dict[str, Any]:
    """Simulate hierarchical DNS resolution from client cache through root, TLD, and authoritative NS."""
    domain = req.domain.strip().lower().rstrip(".")
    parts = domain.split(".")
    tld = parts[-1] if len(parts) > 1 else "com"

    known_records = {
        "google.com": {"A": "142.250.190.46", "AAAA": "2607:f8b0:4005:80b::200e", "MX": "10 smtp.google.com", "CNAME": "www.google.com", "TXT": "v=spf1 include:_spf.google.com ~all"},
        "github.com": {"A": "140.82.114.4", "AAAA": "2606:50c0:8000::154", "MX": "1 aspmx.l.google.com", "CNAME": "github.github.io", "TXT": "MS=ms58704441"},
        "example.com": {"A": "93.184.216.34", "AAAA": "2606:2800:220:1:248:1893:25c8:1946", "MX": "0 .", "CNAME": "example.com", "TXT": "v=spf1 -all"},
        "wikipedia.org": {"A": "208.80.154.224", "AAAA": "2620:0:861:ed1a::1", "MX": "10 mx1001.wikimedia.org", "CNAME": "dyna.wikimedia.org", "TXT": "google-site-verification=wikimedia"},
    }

    if domain in known_records:
        answer = known_records[domain][req.record_type]
    else:
        # Deterministic realistic simulation for any domain entered by student
        h = sum(ord(c) for c in domain)
        fake_ip = f"{(h % 180) + 20}.{(h * 3) % 240}.{(h * 7) % 240}.{(h * 11) % 250 + 1}"
        answer_map = {
            "A": fake_ip,
            "AAAA": f"2001:db8:{h % 9999:x}::{(h * 5) % 9999:x}",
            "MX": f"10 mail.{domain}",
            "CNAME": f"edge.{domain}.cdn.net",
            "TXT": f"v=spf1 ip4:{fake_ip} ~all",
        }
        answer = answer_map[req.record_type]

    steps = [
        {
            "step": 1,
            "from": "Client Browser",
            "to": "OS / Browser Cache",
            "query": f"Cache lookup for {domain} ({req.record_type})",
            "response": "Cache MISS — forwarding query to Recursive Resolver (UDP/53).",
            "latency_ms": 0.5,
        },
        {
            "step": 2,
            "from": "Client Device",
            "to": "Recursive Resolver (1.1.1.1)",
            "query": f"Recursive query: What is the {req.record_type} record for {domain}?",
            "response": "Resolver checks cache (MISS) and begins iterative resolution at Root (.).",
            "latency_ms": 9.0,
        },
        {
            "step": 3,
            "from": "Recursive Resolver",
            "to": "Root Nameserver (a.root-servers.net)",
            "query": f"Where is {domain}?",
            "response": f"Referral: Ask the .{tld} TLD Nameserver at 192.5.6.30.",
            "latency_ms": 18.0,
        },
        {
            "step": 4,
            "from": "Recursive Resolver",
            "to": f".{tld} TLD Nameserver",
            "query": f"Where is {domain}?",
            "response": f"Referral: Authoritative NS for {domain} is ns1.{domain}.",
            "latency_ms": 16.0,
        },
        {
            "step": 5,
            "from": "Recursive Resolver",
            "to": f"Authoritative NS (ns1.{domain})",
            "query": f"Requesting {req.record_type} record for {domain}",
            "response": f"Authoritative Answer: {answer} (TTL: 300s).",
            "latency_ms": 14.0,
        },
        {
            "step": 6,
            "from": "Recursive Resolver",
            "to": "Client Device",
            "query": "Deliver & Cache DNS Response",
            "response": f"Resolved {domain} ({req.record_type}) -> {answer}. Client caches for 300s.",
            "latency_ms": 8.5,
        },
    ]

    log_simulation(
        "dns_dhcp",
        "dns_lookup",
        f"DNS {req.record_type} lookup for {domain} -> {answer}",
        {"domain": domain, "record_type": req.record_type, "answer": answer},
        status="success",
    )
    return {
        "domain": domain,
        "record_type": req.record_type,
        "answer": answer,
        "ttl_seconds": 300,
        "total_latency_ms": 66.0,
        "steps": steps,
    }


@router.post("/dhcp/simulate")
def simulate_dhcp(req: DhcpSimulationRequest) -> Dict[str, Any]:
    """Simulate the 4-step DHCP DORA (Discover, Offer, Request, Acknowledge) lease flow."""
    try:
        net = ipaddress.IPv4Network(req.subnet.strip(), strict=False)
    except ValueError:
        net = ipaddress.IPv4Network("192.168.10.0/24")

    hosts = list(net.hosts())
    gateway = str(hosts[0]) if hosts else "192.168.10.1"
    pool_idx = min(len(hosts) - 1, 20 + (sum(ord(c) for c in req.client_name) % 40))
    assigned_ip = str(hosts[pool_idx]) if hosts else "192.168.10.50"

    steps = [
        {
            "step": 1,
            "phase": "DISCOVER",
            "from": f"{req.client_name} (0.0.0.0)",
            "to": "Broadcast (255.255.255.255:67)",
            "message": f"DHCPDISCOVER from MAC {req.client_mac}",
            "detail": "Client boots with no IP and broadcasts UDP port 67 asking if any DHCP server is available.",
        },
        {
            "step": 2,
            "phase": "OFFER",
            "from": f"DHCP Server ({gateway})",
            "to": f"{req.client_name} (Broadcast / Unicast :68)",
            "message": f"DHCPOFFER: {assigned_ip} / {net.netmask}",
            "detail": f"Server reserves {assigned_ip} temporarily and proposes Gateway {gateway} + DNS 1.1.1.1.",
        },
        {
            "step": 3,
            "phase": "REQUEST",
            "from": f"{req.client_name} (0.0.0.0)",
            "to": "Broadcast (255.255.255.255:67)",
            "message": f"DHCPREQUEST: Accepting {assigned_ip} from {gateway}",
            "detail": "Client formally accepts the offered IP and notifies all other DHCP servers.",
        },
        {
            "step": 4,
            "phase": "ACK",
            "from": f"DHCP Server ({gateway})",
            "to": f"{req.client_name} ({assigned_ip})",
            "message": f"DHCPACK: Lease granted for 24 hours (86400s)",
            "detail": f"Client configures NIC with {assigned_ip}/{net.prefixlen}, Gateway {gateway}, DNS 1.1.1.1.",
        },
    ]

    lease = {
        "client_name": req.client_name,
        "client_mac": req.client_mac,
        "assigned_ip": assigned_ip,
        "subnet_mask": str(net.netmask),
        "gateway": gateway,
        "dns_servers": ["1.1.1.1", "8.8.8.8"],
        "lease_duration": "24 Hours (86,400 s)",
    }

    log_simulation(
        "dns_dhcp",
        "dhcp_dora",
        f"DHCP DORA assigned {assigned_ip} to {req.client_name}",
        lease,
        status="success",
    )
    return {"lease": lease, "steps": steps}
