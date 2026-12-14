"""User preferences, progress tracking, and simulation history endpoints."""

import json
from typing import Any, Dict, List
from fastapi import APIRouter, Query
from app.database import get_connection
from app.models import PreferencesResponse, PreferencesUpdate

router = APIRouter(prefix="/api", tags=["Preferences & History"])


@router.get("/preferences", response_model=PreferencesResponse)
def get_preferences() -> Dict[str, Any]:
    """Fetch persisted user preferences and learning progress."""
    conn = get_connection()
    row = conn.execute("SELECT * FROM user_preferences WHERE id = 1").fetchone()
    conn.close()
    return {
        "theme": row["theme"],
        "active_module": row["active_module"],
        "completed_modules": json.loads(row["completed_modules"]),
        "quiz_best_score": row["quiz_best_score"],
        "quiz_attempts": row["quiz_attempts"],
    }


@router.put("/preferences", response_model=PreferencesResponse)
def update_preferences(payload: PreferencesUpdate) -> Dict[str, Any]:
    """Update theme, active module, completed modules, or quiz progress."""
    conn = get_connection()
    row = conn.execute("SELECT * FROM user_preferences WHERE id = 1").fetchone()

    theme = payload.theme or row["theme"]
    active_module = payload.active_module or row["active_module"]
    completed: List[str] = json.loads(row["completed_modules"])
    if payload.completed_module and payload.completed_module not in completed:
        completed.append(payload.completed_module)

    quiz_best = row["quiz_best_score"]
    quiz_attempts = row["quiz_attempts"]
    if payload.quiz_score is not None:
        quiz_attempts += 1
        quiz_best = max(quiz_best, payload.quiz_score)

    conn.execute(
        """
        UPDATE user_preferences
        SET theme = ?, active_module = ?, completed_modules = ?,
            quiz_best_score = ?, quiz_attempts = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
        """,
        (theme, active_module, json.dumps(completed), quiz_best, quiz_attempts),
    )
    conn.commit()
    conn.close()
    return {
        "theme": theme,
        "active_module": active_module,
        "completed_modules": completed,
        "quiz_best_score": quiz_best,
        "quiz_attempts": quiz_attempts,
    }


@router.post("/preferences/reset-progress", response_model=PreferencesResponse)
def reset_progress() -> Dict[str, Any]:
    """Reset learning progress and quiz scores while keeping theme."""
    conn = get_connection()
    row = conn.execute("SELECT theme FROM user_preferences WHERE id = 1").fetchone()
    theme = row["theme"] if row else "dark"
    conn.execute(
        """
        UPDATE user_preferences
        SET completed_modules = '[]', quiz_best_score = 0, quiz_attempts = 0, updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
        """
    )
    conn.commit()
    conn.close()
    return {
        "theme": theme,
        "active_module": "overview",
        "completed_modules": [],
        "quiz_best_score": 0,
        "quiz_attempts": 0,
    }


@router.get("/history")
def get_simulation_history(limit: int = Query(default=25, ge=1, le=100)) -> Dict[str, Any]:
    """Return recent simulation events stored in SQLite."""
    conn = get_connection()
    rows = conn.execute(
        """
        SELECT id, module, action, summary, details_json, status, created_at
        FROM simulation_history
        ORDER BY id DESC
        LIMIT ?
        """,
        (limit,),
    ).fetchall()
    conn.close()
    items = []
    for r in rows:
        items.append(
            {
                "id": r["id"],
                "module": r["module"],
                "action": r["action"],
                "summary": r["summary"],
                "details": json.loads(r["details_json"]),
                "status": r["status"],
                "created_at": r["created_at"],
            }
        )
    return {"history": items, "total": len(items)}


@router.delete("/history")
def clear_simulation_history() -> Dict[str, str]:
    """Clear stored simulation history."""
    conn = get_connection()
    conn.execute("DELETE FROM simulation_history")
    conn.commit()
    conn.close()
    return {"status": "cleared"}
