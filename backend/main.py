"""
Brainwave GK — FastAPI backend (stateless, no database).

Endpoints:
  GET  /api/health
  GET  /api/categories
  GET  /api/questions?category=&difficulty=&limit=
  GET  /api/random?category=&difficulty=&exclude=q1|q2...

Run:
  pip install -r requirements.txt
  uvicorn main:app --reload --port 8000
"""
from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

ROOT = Path(__file__).parent
QUESTIONS_FILE = ROOT / "questions.json"

app = FastAPI(title="Brainwave GK API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def load_questions() -> list[dict]:
    if not QUESTIONS_FILE.exists():
        return []
    return json.loads(QUESTIONS_FILE.read_text(encoding="utf-8"))


QUESTIONS: list[dict] = load_questions()


def shuffle_options(q: dict) -> dict:
    correct = q["options"][q["correctIndex"]]
    opts = list(q["options"])
    random.shuffle(opts)
    return {**q, "options": opts, "correctIndex": opts.index(correct)}


@app.get("/api/health")
def health():
    return {"status": "ok", "questions": len(QUESTIONS)}


@app.get("/api/categories")
def categories():
    return sorted({q["category"] for q in QUESTIONS})


@app.get("/api/questions")
def list_questions(
    category: Optional[str] = None,
    difficulty: Optional[str] = None,
    limit: int = Query(50, ge=1, le=500),
):
    pool = QUESTIONS
    if category and category != "Mixed":
        pool = [q for q in pool if q["category"] == category]
    if difficulty:
        pool = [q for q in pool if q["difficulty"] == difficulty]
    return [shuffle_options(q) for q in pool[:limit]]


@app.get("/api/random")
def random_question(
    category: Optional[str] = None,
    difficulty: Optional[str] = None,
    exclude: Optional[str] = None,
):
    pool = QUESTIONS
    if category and category != "Mixed":
        pool = [q for q in pool if q["category"] == category]
    if difficulty:
        pool = [q for q in pool if q["difficulty"] == difficulty]
    if not pool:
        raise HTTPException(404, "No matching questions")

    excluded = set((exclude or "").split("|")) if exclude else set()
    fresh = [q for q in pool if q["question"] not in excluded]
    exhausted = False
    if not fresh:
        fresh = pool
        exhausted = True
    return {"question": shuffle_options(random.choice(fresh)), "exhausted": exhausted}
