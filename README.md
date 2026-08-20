# Brainwave — GK Quiz (React frontend + Python backend, NO database)

Two folders you can paste straight into VS Code:

```
brainwave-gk/
├── frontend/   React 18 + Vite + Tailwind CSS v4 + TypeScript
└── backend/    Python FastAPI (stateless — no database at all)
```

Nothing is stored on a server: the username, score, streak and best run live in
the browser's `localStorage`. No Supabase, no SQL, no `.env` needed.

---

## 1. Features

| Feature | Detail |
| --- | --- |
| 1000+ questions | History, Science, Geography, Sports, Arts & Literature, Technology, Culture |
| Jumbled options | Fisher–Yates shuffle every round, so the answer is never in a fixed slot |
| No repeats | A question never repeats until the filtered pool is exhausted |
| Girl AI voice | Welcomes you, says "Correct!" / "Incorrect.", then reads the right answer + explanation (Web Speech API — no key, no network) |
| Voice-synced advance | The next question loads exactly when the voice finishes (with a safety timer) |
| Answer review | Session review: your choice, correct answer, explanation, accuracy |
| Spider-Verse UI | Suit palette, hanging spider thread, corner webs, pop/shake answer animations |

---

## 2. Run the frontend (main app)

The React app lives in `frontend/`, so **you must be inside that folder** (or use
the root shortcut below). Requires Node.js 18+ (`node -v` to check).

```bash
cd brainwave-gk/frontend
npm install
npm run dev
```

Open **http://localhost:5173**. That's the whole app — the question bank is
bundled, so the backend is optional.

Root shortcut (same result, run from `brainwave-gk/`):

```bash
npm install     # installs frontend deps automatically
npm run dev     # starts Vite on http://localhost:5173
```

### If `npm run dev` exits instantly with no URL

1. **Wrong folder.** Running `npm install` / `npm run dev` in a folder without a
   `package.json` (or in `backend/`) exits right away with
   `npm error Missing script: "dev"`. Run it in `brainwave-gk/` or
   `brainwave-gk/frontend/`.
2. **Deps not installed.** `node_modules/` must exist in `frontend/`. Re-run
   `npm install` inside `frontend/`.
3. **Old Node.** Vite 6 needs Node 18+. Upgrade from nodejs.org.
4. **Port busy.** `npm run dev -- --port 5174`.
5. Still stuck? Run `npx vite` inside `frontend/` — it prints the real error.

```bash
npm run build     # production build into frontend/dist
npm run preview   # serve the build locally
```

### Frontend files

```
frontend/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
└── src/
    ├── main.tsx              # React entry
    ├── App.tsx              # two screens, no router needed
    ├── styles.css           # Tailwind v4 theme + Spidey animations
    ├── screens/Landing.tsx  # username login + hero
    ├── screens/Quiz.tsx     # quiz engine + answer review
    ├── components/SpideyFX.tsx
    └── lib/
        ├── questions.ts     # the 1000+ question bank
        └── speech.ts        # girl-voice helper
```

---

## 3. Run the Python backend (optional)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Swagger docs: **http://localhost:8000/docs**

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/categories` | List categories |
| GET | `/api/questions?category=&difficulty=&limit=` | List questions (options pre-shuffled) |
| GET | `/api/random?category=&difficulty=&exclude=q1\|q2` | Random non-repeating question |

It reads `backend/questions.json` and keeps **no state** — no scores, no users,
no database. Regenerate the JSON after editing the TS bank:

```bash
python export_questions.py       # needs bun or `npm i -g tsx`
```

The Vite dev server already proxies `/api` to `http://localhost:8000`, so the
frontend can call the backend without CORS setup.

---

## 4. Deploy

### Frontend (static — Vercel / Netlify / Render Static Site)

| Field | Value |
| --- | --- |
| Root directory | `frontend` |
| Build command | `npm install && npm run build` |
| Publish directory | `dist` |

Vercel CLI: `cd frontend && vercel --prod`. No environment variables required.

### Backend on Render (only if you use it)

| Field | Value |
| --- | --- |
| Root Directory | `backend` |
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn main:app --host 0.0.0.0 --port $PORT` |

Free instances sleep; the first request takes ~30–60s to wake. Narrow
`allow_origins` in `backend/main.py` to your frontend domain in production.

---

## 5. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Voice silent | Browsers block audio until you interact — tap once; speech then works (Web Speech API, no key needed). |
| Voice not female | The app picks the first female-sounding English voice installed on your OS (`src/lib/speech.ts` → `FEMALE_HINTS`); install an English female voice or add its name there. |
| Question advances too fast | Only if the browser never reports speech end — a safety timer advances then. Check a system voice is installed. |
| Stats disappeared | They live in `localStorage` by design (no database). |
| CORS error calling the backend | Adjust `allow_origins` in `backend/main.py`. |
| Port in use | `npm run dev -- --port 3000` or `uvicorn main:app --port 8001`. |

MIT licensed — use it freely.
