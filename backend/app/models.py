"""Pydantic request and response schemas for NetVision API."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


# --- Preferences & Progress ---
class PreferencesUpdate(BaseModel):
    theme: Optional[Literal["dark", "light"]] = None
    active_module: Optional[str] = None
    completed_module: Optional[str] = None
    quiz_score: Optional[int] = Field(default=None, ge=0, le=100)


class PreferencesResponse(BaseModel):
    theme: str
    active_module: str
    completed_modules: List[str]
    quiz_best_score: int
    quiz_attempts: int


# --- Topology Simulator (Module 1) ---
class TopologyNode(BaseModel):
    id: str
    type: Literal["pc", "router", "switch", "server"]
    label: str = Field(min_length=1, max_length=60)
    ip: str
    mac: str
    subnet: str = "255.255.255.0"
    gateway: str = "192.168.1.1"
    x: float
    y: float


class TopologyEdge(BaseModel):
    id: str
    source: str
    target: str
    bandwidth: str = "1 Gbps"
    latency_ms: float = Field(default=2.0, ge=0.1, le=1000.0)


class TopologyPayload(BaseModel):
    name: str = "Custom Topology"
    nodes: List[TopologyNode]
    edges: List[TopologyEdge]


class PacketSimulationRequest(BaseModel):
    source_id: str
    dest_id: str
    protocol: Literal["HTTP", "HTTPS", "ICMP", "DNS", "FTP", "SSH"] = "HTTPS"
    payload_size_bytes: int = Field(default=1024, ge=64, le=65535)


# --- TCP vs UDP (Module 3) ---
class TcpUdpSimulationRequest(BaseModel):
    protocol: Literal["TCP", "UDP"]
    scenario: Literal["web_browsing", "file_transfer", "video_streaming", "online_gaming"]
    packet_count: int = Field(default=6, ge=3, le=12)
    drop_rate_percent: int = Field(default=20, ge=0, le=50)


# --- IP Addressing & Subnetting (Module 4) ---
class SubnetCalculationRequest(BaseModel):
    ip_address: str
    cidr: int = Field(ge=1, le=32)


class SubnetCheckAnswerRequest(BaseModel):
    ip_address: str
    cidr: int = Field(ge=1, le=30)
    network_address: str
    broadcast_address: str
    usable_hosts: int = Field(ge=0)


# --- DNS & DHCP (Module 6) ---
class DnsSimulationRequest(BaseModel):
    domain: str = Field(min_length=3, max_length=120)
    record_type: Literal["A", "AAAA", "MX", "CNAME", "TXT"] = "A"


class DhcpSimulationRequest(BaseModel):
    client_name: str = Field(default="Student-Laptop", min_length=2, max_length=50)
    client_mac: str = Field(default="AA:BB:CC:11:22:33")
    subnet: str = Field(default="192.168.10.0/24")


# --- Network Security (Module 7) ---
class FirewallRuleCreate(BaseModel):
    priority: int = Field(ge=1, le=999)
    name: str = Field(min_length=2, max_length=80)
    action: Literal["ALLOW", "DENY"]
    protocol: Literal["TCP", "UDP", "ICMP", "ANY"]
    source_ip: str = Field(min_length=1, max_length=40)
    dest_port: str = Field(min_length=1, max_length=15)
    description: str = ""


class FirewallPacketTestRequest(BaseModel):
    source_ip: str
    dest_ip: str
    protocol: Literal["TCP", "UDP", "ICMP"]
    dest_port: int = Field(ge=0, le=65535)


# --- Practical Lab (Module 8) ---
class LabPingRequest(BaseModel):
    target: str = Field(min_length=1, max_length=120)
    count: int = Field(default=4, ge=1, le=8)


class LabTracerouteRequest(BaseModel):
    target: str = Field(min_length=1, max_length=120)


class LabDnsLookupRequest(BaseModel):
    domain: str = Field(min_length=3, max_length=120)
    record_type: Literal["A", "AAAA", "MX", "NS"] = "A"


class LabHandshakeRequest(BaseModel):
    client_ip: str = "192.168.1.10"
    server_ip: str = "93.184.216.34"
    port: int = Field(default=443, ge=1, le=65535)


class LabRouterSwitchRequest(BaseModel):
    source_mac: str = "00:1A:2B:3C:4D:01"
    source_ip: str = "192.168.1.10"
    dest_ip: str = "10.0.0.50"


# --- Quiz ---
class QuizSubmission(BaseModel):
    answers: Dict[str, int]
