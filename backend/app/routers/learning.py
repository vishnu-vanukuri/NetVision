"""Learning Center: Interactive Quizzes, Interview Q&A, and Global Topic Search."""

from typing import Any, Dict, List
from fastapi import APIRouter, Query
from app.database import get_connection, log_simulation
from app.models import QuizSubmission

router = APIRouter(prefix="/api/learning", tags=["Learning Center"])

QUIZ_QUESTIONS: List[Dict[str, Any]] = [
    {
        "id": "q1",
        "topic": "OSI Model",
        "question": "Which OSI layer is responsible for logical IP addressing and routing packets between networks?",
        "options": ["Layer 2 - Data Link", "Layer 3 - Network", "Layer 4 - Transport", "Layer 5 - Session"],
        "correct_index": 1,
        "explanation": "Layer 3 (Network Layer) uses IP addresses and routers to determine the best path across different networks.",
    },
    {
        "id": "q2",
        "topic": "TCP vs UDP",
        "question": "Which protocol uses a three-way handshake (SYN, SYN-ACK, ACK) and guarantees reliable, ordered delivery?",
        "options": ["UDP", "ICMP", "TCP", "ARP"],
        "correct_index": 2,
        "explanation": "TCP is connection-oriented and uses sequence numbers, acknowledgements, and retransmission to guarantee delivery.",
    },
    {
        "id": "q3",
        "topic": "Subnetting",
        "question": "How many usable host IP addresses are available in a /24 (255.255.255.0) IPv4 subnet?",
        "options": ["256", "255", "254", "252"],
        "correct_index": 2,
        "explanation": "A /24 subnet has 2^8 = 256 total addresses, minus 2 (network address and broadcast address) = 254 usable hosts.",
    },
    {
        "id": "q4",
        "topic": "DNS & DHCP",
        "question": "What are the four steps of the DHCP lease process (DORA) in exact order?",
        "options": [
            "Discover, Offer, Request, Acknowledge",
            "Detect, Open, Route, Assign",
            "Discover, Open, Reply, Accept",
            "Dial, Offer, Renew, Ack",
        ],
        "correct_index": 0,
        "explanation": "DHCP uses Discover -> Offer -> Request -> Acknowledge (DORA) over UDP ports 67/68.",
    },
    {
        "id": "q5",
        "topic": "Network Security",
        "question": "Which port and protocol combination provides encrypted web browsing?",
        "options": ["HTTP on Port 80", "Telnet on Port 23", "HTTPS on Port 443", "FTP on Port 21"],
        "correct_index": 2,
        "explanation": "HTTPS runs HTTP over TLS on TCP port 443, encrypting traffic and authenticating the server via certificates.",
    },
    {
        "id": "q6",
        "topic": "Routing & Switching",
        "question": "As a packet travels through multiple routers from your laptop to a web server, what changes at every router hop?",
        "options": ["Source IP address", "Destination IP address", "Layer 2 MAC addresses & TTL", "TCP destination port"],
        "correct_index": 2,
        "explanation": "End-to-end IP addresses stay the same (unless NAT applies), while routers decrement TTL and rewrite Layer 2 MAC addresses for each hop.",
    },
]

INTERVIEW_QA: List[Dict[str, str]] = [
    {
        "id": "iq1",
        "category": "Core Networking",
        "difficulty": "Beginner",
        "question": "What is the difference between a Switch and a Router?",
        "answer": "A Switch operates at Layer 2 (Data Link) and connects devices within the same LAN using MAC addresses. A Router operates at Layer 3 (Network) and connects different networks together using IP addresses and routing tables.",
    },
    {
        "id": "iq2",
        "category": "Transport Layer",
        "difficulty": "Beginner",
        "question": "When would you choose UDP over TCP?",
        "answer": "Choose UDP when low latency matters more than 100% packet recovery—such as live video streaming, VoIP calls, online multiplayer gaming, and DNS lookups—because UDP avoids handshake overhead and retransmission stalls.",
    },
    {
        "id": "iq3",
        "category": "Protocols",
        "difficulty": "Intermediate",
        "question": "Explain what happens step-by-step when you type a URL like https://example.com in a browser.",
        "answer": "1) Browser checks DNS cache and resolves domain to IP via Recursive/Root/TLD/Authoritative DNS. 2) Client completes a TCP 3-way handshake with server port 443. 3) TLS handshake negotiates encryption keys and verifies X.509 certificate. 4) Browser sends encrypted HTTP GET request and renders the HTML response.",
    },
    {
        "id": "iq4",
        "category": "IP Addressing",
        "difficulty": "Intermediate",
        "question": "Why do private IP addresses (192.168.x.x, 10.x.x.x) need NAT to reach the internet?",
        "answer": "Private IPv4 addresses (RFC 1918) are not routable on the public internet. A router running NAT (Network Address Translation) translates internal private IPs into its single public WAN IP and tracks connections in a translation table.",
    },
    {
        "id": "iq5",
        "category": "Troubleshooting",
        "difficulty": "Intermediate",
        "question": "How do ping and traceroute differ when diagnosing connectivity issues?",
        "answer": "Ping tests end-to-end reachability and round-trip latency to a target using ICMP Echo messages. Traceroute reveals every intermediate router hop along the path by incrementing the IP TTL field, showing exactly where packets slow down or drop.",
    },
    {
        "id": "iq6",
        "category": "Security",
        "difficulty": "Advanced",
        "question": "How does a Stateful Firewall differ from a Stateless Packet Filter?",
        "answer": "A stateless firewall inspects each packet in isolation against static IP/port rules. A stateful firewall tracks active connection states (e.g., TCP SYN/ESTABLISHED), automatically allowing return traffic for valid outbound sessions.",
    },
]

SEARCH_TOPICS: List[Dict[str, str]] = [
    {"title": "Network Topology & Packet Routing", "module": "topology", "keywords": "router switch pc server mac ip hop topology graph", "summary": "Build networks and animate packets across devices."},
    {"title": "7-Layer OSI Model & Encapsulation", "module": "osi", "keywords": "osi physical data link network transport session presentation application pdu frame segment", "summary": "Explore all 7 OSI layers, PDUs, protocols, and examples."},
    {"title": "TCP vs UDP & Three-Way Handshake", "module": "tcp-udp", "keywords": "tcp udp syn ack retransmission reliable streaming gaming port", "summary": "Compare reliable ordered TCP with fast connectionless UDP."},
    {"title": "IPv4 Subnetting, CIDR & IPv6", "module": "subnetting", "keywords": "ip ipv4 ipv6 subnet mask cidr network broadcast host private public rfc1918", "summary": "Calculate subnets, usable ranges, and practice CIDR math."},
    {"title": "Network Monitoring & Bandwidth Metrics", "module": "monitoring", "keywords": "bandwidth upload download latency jitter packet loss throughput chart", "summary": "Monitor live simulated traffic, latency, and interface health."},
    {"title": "DNS Resolution & DHCP DORA", "module": "dns-dhcp", "keywords": "dns domain ip root tld authoritative dhcp dora discover offer request lease", "summary": "Trace domain name lookups and automatic IP assignment."},
    {"title": "Firewalls, VPN, HTTPS & Encryption", "module": "security", "keywords": "firewall acl packet filter vpn tls https ssh encryption authentication", "summary": "Test firewall rules and compare secure vs insecure protocols."},
    {"title": "Practical Networking Lab (Ping, Traceroute)", "module": "lab", "keywords": "ping traceroute dig nslookup handshake arp switch router cli", "summary": "Run interactive networking diagnostics and inspect output."},
    {"title": "Networking Quizzes & Interview Prep", "module": "learning", "keywords": "quiz test interview questions answers progress score", "summary": "Test your knowledge and review common interview questions."},
]


@router.get("/quiz")
def get_quiz() -> Dict[str, Any]:
    """Return networking quiz questions (without leaking answers in plain view until graded, or include options)."""
    sanitized = [
        {"id": q["id"], "topic": q["topic"], "question": q["question"], "options": q["options"]}
        for q in QUIZ_QUESTIONS
    ]
    return {"questions": sanitized}


@router.post("/quiz/submit")
def submit_quiz(submission: QuizSubmission) -> Dict[str, Any]:
    """Grade quiz answers, return explanations, and update SQLite progress."""
    correct_count = 0
    results = []

    for q in QUIZ_QUESTIONS:
        qid = q["id"]
        chosen = submission.answers.get(qid, -1)
        is_correct = chosen == q["correct_index"]
        if is_correct:
            correct_count += 1
        results.append(
            {
                "id": qid,
                "topic": q["topic"],
                "question": q["question"],
                "chosen_index": chosen,
                "correct_index": q["correct_index"],
                "is_correct": is_correct,
                "explanation": q["explanation"],
            }
        )

    score_pct = round((correct_count / len(QUIZ_QUESTIONS)) * 100)

    conn = get_connection()
    row = conn.execute("SELECT quiz_best_score, quiz_attempts FROM user_preferences WHERE id = 1").fetchone()
    new_best = max(row["quiz_best_score"], score_pct)
    new_attempts = row["quiz_attempts"] + 1
    conn.execute(
        "UPDATE user_preferences SET quiz_best_score = ?, quiz_attempts = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1",
        (new_best, new_attempts),
    )
    conn.commit()
    conn.close()

    log_simulation("learning", "quiz_submit", f"Completed Networking Quiz: {correct_count}/{len(QUIZ_QUESTIONS)} ({score_pct}%)", {"score": score_pct})

    return {
        "score": score_pct,
        "correct_count": correct_count,
        "total_questions": len(QUIZ_QUESTIONS),
        "best_score": new_best,
        "attempts": new_attempts,
        "results": results,
    }


@router.get("/interview-qa")
def get_interview_qa() -> Dict[str, Any]:
    """Return practical networking interview questions and answers."""
    return {"items": INTERVIEW_QA}


@router.get("/search")
def search_topics(q: str = Query(default="", max_length=100)) -> Dict[str, Any]:
    """Search across networking modules, concepts, and interview Q&A."""
    query = q.strip().lower()
    if not query:
        return {"topics": SEARCH_TOPICS, "interview_matches": []}

    matched_topics = [
        t
        for t in SEARCH_TOPICS
        if query in t["title"].lower() or query in t["keywords"].lower() or query in t["summary"].lower()
    ]
    matched_qa = [
        item
        for item in INTERVIEW_QA
        if query in item["question"].lower() or query in item["answer"].lower() or query in item["category"].lower()
    ]
    return {"topics": matched_topics, "interview_matches": matched_qa}
