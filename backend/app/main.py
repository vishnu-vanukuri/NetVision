"""NetVision FastAPI Main Application Entrypoint."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.routers import lab, learning, monitoring, networking, preferences, security, topology


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize SQLite schema and default seed records on startup."""
    init_db()
    yield


app = FastAPI(
    title="NetVision API",
    description="Educational Computer Networking Simulator & Network Monitoring Dashboard REST API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(preferences.router)
app.include_router(topology.router)
app.include_router(networking.router)
app.include_router(monitoring.router)
app.include_router(security.router)
app.include_router(lab.router)
app.include_router(learning.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    """Health check endpoint."""
    return {"status": "ok", "service": "NetVision API"}
