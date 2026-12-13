<div align="center">

# VeriBrief

**Turn messy client chats into verbatim-verified project briefs—without AI inventing fake scope.**

[![Track: BriefReady](https://img.shields.io/badge/Track-BriefReady-FFE600?style=flat-square&labelColor=111111)](https://github.com)
[![Team: Alpha Gambit](https://img.shields.io/badge/Team-Alpha_Gambit-111111?style=flat-square&labelColor=111111)](#9-team-contributions--integrity)
[![Stack: Next.js + FastAPI](https://img.shields.io/badge/Stack-Next.js_%2B_FastAPI-4ADE80?style=flat-square&labelColor=111111)](#6-tech-stack-apis--licences)
[![Deployment: Vercel Unified](https://img.shields.io/badge/Deployment-Vercel_Unified-FFE600?style=flat-square&labelColor=111111)](#5-system-architecture)
[![Privacy: Zero-Storage](https://img.shields.io/badge/Privacy-Zero--Storage-4ADE80?style=flat-square&labelColor=111111)](#3-core-capabilities)
[![Tests: Pytest Passing](https://img.shields.io/badge/Tests-Pytest_Passing-4ADE80?style=flat-square&labelColor=111111)](#7-quick-start--running-the-test-suite)

<p>
  <a href="#live-demo">Live Demo</a> &middot;
  <a href="#5-system-architecture">Architecture</a> &middot;
  <a href="#4-the-three-named-improvements">3 Improvements</a> &middot;
  <a href="#7-quick-start--running-the-test-suite">Local Setup</a> &middot;
  <a href="DISCLOSURES.md">Disclosures</a>
</p>

</div>

---

<a id="live-demo"></a>


<div align="center">
  <img src="docs/screenshots/workbench.png" alt="VeriBrief Two-Pane Evidence Workbench displaying pinned verbatim client highlights alongside Scope Audit, Editable Brief, and Client Questions" width="100%" />
  <p><em>Two-Pane Evidence Workbench: pinned verbatim source highlights on the left synced with Scope Audit, Editable Brief, and Client Questions on the right.</em></p>
</div>

---

## 2. The Problem & Epistemic Honesty

Freelancers and small agencies receive fragmented client requests over WhatsApp, email, and chat (for example: *"Build a modern website quickly, maybe add online ordering ASAP"*). Generic AI assistants fall into an **epistemic honesty trap**: when asked to write a project brief from vague notes, they silently invent page counts, timelines, feature lists, and deliverables—creating scope disputes before a project is even quoted.

| Typical AI Scope Generators | VeriBrief |
| :--- | :--- |
| **Silently invent missing scope:** Fill in unstated page counts, tech stacks, or timelines to sound complete. | **Zero-Invention Law:** Unstated decisions stay locked as `[To be confirmed]` across all 7 scope pillars. |
| **Paraphrase without proof:** Summarize requirements with no tie back to exact client wording. | **Verbatim-Quote Gate:** Every `confirmed` and `unclear` item must match an exact substring in `raw_request`. |
| **Hide vague weasel words:** Treat *"modern"*, *"quickly"*, or *"maybe"* as settled deliverables. | **Hybrid Ambiguity Detection:** Flags subjective, unbounded, and optional phrasing via LLM + deterministic regex. |
| **Persist client chats on servers:** Store sensitive messages in third-party databases. | **Zero-Storage Privacy:** Stateless API in memory; drafts live strictly in browser `localStorage`. |

> [!IMPORTANT]
> **Hard Anti-Hallucination Guarantee:** If the LLM outputs a requirement whose `verbatim_quote` cannot be programmatically verified against the raw client input, VeriBrief strips the quote, downgrades the item to `missing`, and surfaces a visible `GUARDRAIL: UNVERIFIED ASSUMPTION DOWNGRADED` badge.

---

## 3. Core Capabilities

| Capability | What It Does |
| :--- | :--- |
| **Two-Pane Evidence Workbench** | Sticky left pane shows the unedited original request; right pane organizes work across `Scope Audit`, `Editable Brief & Checklist`, and `Client Questions`. |
| **Deterministic Verbatim-Quote Verifier** | Validates every LLM quote against `raw_request` (exact and whitespace-normalized span mapping) and blocks fabricated claims before responding. |
| **Regex Weasel-Word & Ambiguity Scanner** | Scans input with word-boundary regexes across `Subjective`, `Unbounded`, and `Optionality` categories and merges any risks the LLM missed. |
| **Scope Readiness Score & Out-of-Scope Guard** | Scores how many of the 7 core pillars are settled (`high`, `medium`, or `low` risk) and drafts polite `Explicitly Not Included` boundaries. |
| **Live "Resolve & Promote" Loop** | Resolving any `[To be confirmed]` brief field promotes it to `USER CONFIRMED` and recalculates Readiness Score and risk level immediately in the browser. |
| **WhatsApp / Formal Email Tone Switcher** | Formats selected follow-up questions for `WhatsApp / Chat` or `Formal Email`, alongside 1-click **Markdown** and **Plain Text** brief exports. |
| **Zero-Storage Privacy Mode** | No database and no server persistence; workspace edits live strictly in browser `localStorage` with a 1-click `Clear Workspace` wipe control. |

---

## 4. The Three Named Improvements

### 01. Deterministic Verbatim-Quote Verifier
- **Implementation:** [`frontend/api/app/services/quote_verifier.py`](frontend/api/app/services/quote_verifier.py), [`frontend/api/app/services/ambiguity_scanner.py`](frontend/api/app/services/ambiguity_scanner.py), [`frontend/api/app/schemas.py`](frontend/api/app/schemas.py)
- **How it works:** Runs `verify_and_ground_items(raw_request, items)` after structured Gemini extraction. Confirmed and unclear claims are matched against `raw_request` first by exact substring, then by case-insensitive whitespace-normalized character mapping to attach an exact `QuoteSpan(start, end, text)`. Any unverified claim is automatically downgraded to `status = "missing"` (`was_downgraded = True`, incrementing `hallucinations_blocked`), and missed weasel words from `scan_ambiguities()` are merged as `unclear` items.

### 02. Bidirectional Inline Source Highlighting
- **Implementation:** [`frontend/src/components/OriginalRequestPane.tsx`](frontend/src/components/OriginalRequestPane.tsx), [`frontend/src/components/AuditTab.tsx`](frontend/src/components/AuditTab.tsx), [`frontend/src/components/Workbench.tsx`](frontend/src/components/Workbench.tsx)
- **How it works:** Renders `raw_request` as non-overlapping Mint (`confirmed`) and Amber (`unclear`) `<mark>` segments, prioritizing the currently active item so zero characters are duplicated or dropped. Clicking any highlight in the left pane switches to `1. Scope Audit` and scrolls the matching card into view; clicking a card or quote on the right focuses and scrolls smoothly to the exact `<mark>` on the left (keyboard accessible via `Enter` / `Space`).

### 03. Live "Resolve & Promote" Loop + WhatsApp / Formal Email Tone Switcher
- **Implementation:** [`frontend/src/components/BriefTab.tsx`](frontend/src/components/BriefTab.tsx), [`frontend/src/components/QuestionsTab.tsx`](frontend/src/components/QuestionsTab.tsx), [`frontend/src/lib/readiness.ts`](frontend/src/lib/readiness.ts), [`frontend/src/lib/formatters.ts`](frontend/src/lib/formatters.ts), [`frontend/src/lib/storage.ts`](frontend/src/lib/storage.ts)
- **How it works:** Users can inline-resolve `[To be confirmed]` fields, manage the deliverables checklist, and customize out-of-scope exclusions. Saving non-empty text promotes the pillar to `USER CONFIRMED` and runs `recalculateReadiness()` client-side; clearing a field reverts it to `[To be confirmed]` so assumptions never persist. Tab 3 lets users toggle individual questions, edit copy inline, switch between `WhatsApp / Chat` and `Formal Email` templates, and copy in one click.

---

## 5. System Architecture

```mermaid
flowchart LR
    A["Client (Next.js + Tailwind + localStorage)"] --> B["Unified Vercel API (/api/analyze)"]
    B --> C["Few-Shot Gemini JSON Extractor"]
    B --> D["Regex Ambiguity Scanner"]
    C --> E["Deterministic Verbatim-Quote Verifier (Gate)"]
    D --> E
    E --> F["Validated JSON + Span Indices + Scope Readiness Score"]
    F --> A
```

- **Why Unified Vercel Serverless (`frontend/api/`):** Hosting the Next.js frontend and FastAPI serverless function (`frontend/api/index.py` via `frontend/vercel.json`) in a single Vercel project enables same-origin `/api/analyze` calls in production with zero cross-origin friction and a configured `30s` `maxDuration`.
- **Why Deterministic Verification:** LLMs are strong at semantic classification across 7 scope pillars but unreliable at abstaining when prompts are sparse. Pairing Gemini structured JSON (`temperature=0.1` + `<CLIENT_REQUEST>` untrusted-data boundaries) with programmatic substring verification makes hallucination blocking deterministic and testable.
- **Why Zero-Storage Privacy:** Client briefs often contain confidential business details. Keeping `POST /api/analyze` completely stateless and persisting active drafts solely in browser `localStorage` (`veribrief_workspace_v1`) eliminates server data exposure.

---

## 6. Tech Stack, APIs & Licences

| Layer | Technology / Service | Licence & Role |
| :--- | :--- | :--- |
| **Frontend** | Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3` | MIT — Neobrutalist two-pane UI, state & client persistence |
| **Backend** | FastAPI, Pydantic, Uvicorn, `python-dotenv` | MIT / BSD-3-Clause — Stateless REST API, schemas & rate limiting |
| **AI Model** | Google Gemini API (`gemini-2.5-flash` via `google-genai` SDK) | External API (Apache-2.0 SDK) — Structured JSON extraction |
| **Testing** | Pytest, HTTPX (`TestClient`), ESLint (`eslint-config-next`) | MIT / BSD-3-Clause — Offline unit, guardrail & API regression tests |
| **Deployment** | Vercel (Next.js + Python Serverless Functions) | Unified single-project hosting (`frontend/` Root Directory) |

---

## 7. Quick Start & Running the Test Suite

### Environment Variables

- **Backend / Vercel Serverless (`GEMINI_API_KEY`, `GEMINI_MODEL`):**
  - `GEMINI_API_KEY` — Required for live Gemini extraction (`backend/.env` locally, or Vercel Environment Variables in production).
  - `GEMINI_MODEL` — Defaults to `gemini-2.5-flash`.
  - `ALLOWED_ORIGINS` — Optional comma-separated origins for local cross-origin dev (defaults to `http://localhost:3000`).
- **Frontend (`frontend/.env.local` for local dev only):**
  - `NEXT_PUBLIC_API_URL=http://localhost:8000` (leave unset on Vercel so requests use same-origin `/api/analyze`).

### Backend & Automated Pytest Suite

> [!NOTE]
> All 15 tests in `backend/tests/` (`test_verifier.py`, `test_api.py`, `test_edge_cases.py`) run completely **offline** with mocked LLM responses—no live `GEMINI_API_KEY` is required to verify quote grounding, hallucination downgrading, prompt-injection defense, or rate limiting.

```bash
# 1. Install backend dependencies
pip install -r backend/requirements.txt

# 2. Run the full regression suite from the repository root
pytest -v

# 3. Start the local FastAPI server (requires GEMINI_API_KEY in backend/.env)
uvicorn app.main:app --app-dir frontend/api --reload --port 8000
```

### Frontend Local Development & Production Build

```bash
cd frontend
npm install
cp .env.example .env.local   # Sets NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

Verify linting and production compilation:

```bash
cd frontend
npm run lint
npm run build
```

---

## 8. Project Structure

```text
VeriBrief/
├── AGENTS.md                           # Non-negotiable engineering laws & Neobrutalist tokens
├── DISCLOSURES.md                      # Hackathon build, AI model & open-source disclosures
├── pytest.ini                          # Points pytest at backend/tests with frontend/api pythonpath
├── README.md
├── backend/
│   ├── .env.example                    # Local backend environment template
│   ├── requirements.txt                # Full backend + test dependencies
│   └── tests/
│       ├── test_api.py                 # Endpoint, schema, 422/503/429 & health tests
│       ├── test_edge_cases.py          # Prompt injection, Unicode/emojis, CORS & LLM retry tests
│       └── test_verifier.py            # QuoteSpan indexing, hallucination downgrade & regex tests
└── frontend/                           # Vercel Root Directory
    ├── .env.example                    # Local frontend environment template
    ├── requirements.txt                # Lean serverless dependencies for Vercel Python runtime
    ├── vercel.json                     # 30s maxDuration & /api/(.*) rewrite to api/index.py
    ├── api/
    │   ├── index.py                    # Vercel serverless entrypoint exposing FastAPI app
    │   └── app/
    │       ├── main.py                 # FastAPI app, CORS, /health, /api/health, /api/analyze
    │       ├── schemas.py              # Strict Pydantic request/response contracts
    │       └── services/
    │           ├── ambiguity_scanner.py
    │           ├── brief_builder.py
    │           ├── llm_extractor.py
    │           └── quote_verifier.py
    └── src/
        ├── app/
        │   ├── globals.css             # Strict light-mode Neobrutalist design tokens
        │   ├── layout.tsx              # Space Grotesk, Inter & JetBrains Mono fonts
        │   └── page.tsx                # Intake/Workbench router + localStorage hydration
        ├── components/
        │   ├── AuditTab.tsx            # Scope Audit filter pills, cards & guardrail badges
        │   ├── BriefTab.tsx            # Inline 7-pillar brief, checklist, scope guard & copy
        │   ├── IntakePanel.tsx         # TopBar, intake form, 1-click samples & loading/error UI
        │   ├── OriginalRequestPane.tsx # Pinned request with bidirectional <mark> highlighting
        │   ├── QuestionsTab.tsx        # WhatsApp / Formal Email tone switcher & live preview
        │   ├── ReadinessBar.tsx        # Live Scope Readiness Score & verification proof pills
        │   └── Workbench.tsx           # Responsive two-pane container & accessible tabpanel
        ├── lib/
        │   ├── api.ts                  # Typed fetch wrapper for /api/analyze
        │   ├── formatters.ts           # Markdown, Plain Text & WhatsApp/Email formatters
        │   ├── readiness.ts            # Deterministic client-side Resolve & Promote scorer
        │   ├── samples.ts              # 4 curated sample client requests
        │   └── storage.ts              # SSR-safe browser localStorage persistence
        └── types/
            └── veribrief.ts            # Shared TypeScript interfaces mirroring Pydantic schemas
```

---

## 9. Team, Contributions & Integrity

- **Team:** Alpha Gambit
- **Solo Builder:** **Anshuman Singh** — System Architecture, FastAPI & Anti-Hallucination Guardrails, Gemini Few-Shot Prompting, Next.js Neobrutalist UI, Accessibility Polish, Automated Pytest Suite, and Vercel Unified Deployment.
- **Disclosures:** Full hackathon integrity attestations, external AI model usage, and open-source library licences are documented in [`DISCLOSURES.md`](DISCLOSURES.md).
