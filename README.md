# VeriBrief

**Evidence-grounded client brief verification and anti-hallucination scope workbench.**  
Built by **Team Alpha Gambit** (Solo Builder: **Anshuman Singh**) for the **BriefReady** track.

---

## 1. Overview & Problem Solved

Freelancers and small agencies routinely receive messy, incomplete, and contradictory client messages across WhatsApp, email, and chat (e.g., *"Build a modern website quickly, maybe add online ordering ASAP"*). Standard AI assistants fall into the **AI hallucination trap**: when asked to turn vague notes into a project brief, they silently invent page counts, timelines, feature checklists, and budget assumptions—creating costly scope disputes before work even starts.

**VeriBrief** enforces a **Zero-Invention Rule**:
- Every confirmed or unclear requirement **must** be anchored to a **programmatically verified verbatim quote** (`QuoteSpan`) from the raw client message.
- Any claim the LLM invents or paraphrases without an exact substring match is **automatically downgraded to `Missing`** and flagged with `was_downgraded = true`.
- Unstated scope pillars strictly remain **`[To be confirmed]`** until the user explicitly resolves them.

---

## 2. Live Demo & Unified Deployment (Vercel)

- **Frontend + API (Vercel Unified Deployment):** `[Add deployed Vercel URL]`
- **API Health Check:** `[Add deployed Vercel URL]/api/health` (returns `{"status": "ok", "service": "veribrief"}`)

### Deploying on Vercel (Single Project)
1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Vercel automatically builds the Next.js frontend and bundles the FastAPI backend via `frontend/api/index.py`, `frontend/requirements.txt`, and `frontend/vercel.json` (`maxDuration: 30` and `/api/(.*)` rewrite).
3. Configure environment variables in Vercel Project Settings:
   - `GEMINI_API_KEY` (required)
   - `GEMINI_MODEL` (`gemini-2.5-flash`, optional)
4. Leave `NEXT_PUBLIC_API_URL` unset in production so frontend requests target same-origin `/api/analyze` with zero CORS configuration required.

---

## 3. Architecture & Technical Decisions

VeriBrief uses a stateless **Next.js + FastAPI** architecture with zero server-side persistence:

1. **Two-Pane Evidence Workbench (Frontend):**
   - **Left Pane (Pinned):** Displays the unedited `raw_request` with non-overlapping Mint (`Confirmed`) and Amber (`Unclear / Vague`) `<mark>` highlights.
   - **Right Pane (3 Tabs):** `1. Scope Audit` (evidence cards + guardrail badges), `2. Editable Brief & Checklist` (inline 7-pillar editor + deliverables + out-of-scope guard + Markdown/Plain Text export), and `3. Client Questions` (blocker-first questions + WhatsApp/Email tone switcher).
2. **Hybrid LLM + Deterministic Regex Ambiguity Scanner:**
   - Gemini (`gemini-2.5-flash` via `google-genai`) performs structured JSON extraction across 7 scope pillars (`deliverables`, `features`, `content_assets`, `timeline`, `constraints`, `responsibilities`, `definition_of_done`) inside `<CLIENT_REQUEST>...</CLIENT_REQUEST>` untrusted-data boundaries.
   - A deterministic regex scanner (`ambiguity_scanner.py`) catches 30+ high-risk freelance weasel words across **Subjective** (`modern`, `clean`, `simple`, `premium`, etc.), **Unbounded** (`asap`, `quickly`, `etc.`, `unlimited`, etc.), and **Optionality** (`maybe`, `if possible`, `nice to have`, etc.) categories—merging any risks the LLM missed.
3. **Deterministic Verbatim-Quote Verifier:**
   - Every `confirmed` / `unclear` item returned by the LLM is checked against `raw_request` (exact match, then case-insensitive whitespace-normalized mapping back to exact character indices) in `quote_verifier.py`.
   - Unmatched quotes are stripped and downgraded to `missing` (`hallucinations_blocked` counter incremented).
4. **Zero-Storage Privacy Architecture:**
   - No database, no server-side logs of client messages, and no persistent request storage. All analysis is stateless and in-memory (`POST /api/analyze`), while user edits persist exclusively in browser `localStorage` (`veribrief_workspace_v1`) with a 1-click **`Clear Workspace`** wipe button.

---

## 4. Core Capabilities Delivered

- **Deterministic Verbatim-Quote Verifier:** Programmatically grounds every claim to exact character spans (`start`, `end`, `text`) and blocks unverified LLM fabrications before the response ever leaves the backend.
- **Bidirectional Inline Source Highlighting:** Clicking a highlighted span in the pinned client request focuses and scrolls to the matching audit card; clicking an audit card or quote highlights and scrolls to the exact phrase in the original message.
- **Live "Resolve & Promote" Loop + WhatsApp/Email Tone Switcher:** Resolving any `[To be confirmed]` brief field promotes it to `USER CONFIRMED` and recalculates the 7-pillar Scope Readiness Score live in the browser (`recalculateReadiness`), while Tab 3 formats selected follow-up questions for either `WhatsApp / Chat` or `Formal Email`.

---

## 5. APIs, Models & Libraries Used

| Layer | Technology / Model | License / Role |
| :--- | :--- | :--- |
| Frontend Framework | Next.js (`16.5.1`), React (`19.3.1`), TypeScript (`^5`) | MIT — App Router UI & strict types |
| Styling | Tailwind CSS (`4.3.3`) | MIT — Neobrutalist light-mode design system |
| Backend API | FastAPI, Uvicorn, Pydantic | MIT — Stateless REST API & schema validation |
| Config & Testing | `python-dotenv`, `pytest`, `httpx` | MIT / BSD — Env config & automated test suite |
| AI Extraction | Google Gemini API (`gemini-2.5-flash` via `google-genai`) | External API — Structured JSON extraction |

---

## 6. Local Setup & Running Tests

### Backend (`frontend/api/`)

```bash
cd backend
python -m pip install -r requirements.txt
cp .env.example .env   # Add your GEMINI_API_KEY
cd ../frontend/api
uvicorn app.main:app --reload --port 8000
```

Run the automated backend regression suite from the repo root (configured via `pytest.ini`, no live API key required):

```bash
pytest -v
```

### Frontend (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

Run production build & lint checks:

```bash
cd frontend
npm run lint
npm run build
```

---

## 7. Team & Individual Contribution

- **Team:** Alpha Gambit
- **Solo Builder:** **Anshuman Singh** — Full-stack architecture, Gemini structured extraction & prompt-injection boundaries, deterministic quote verifier & regex scanner, Neobrutalist two-pane UI, accessibility polish, automated test suite, and Vercel unified deployment setup.
