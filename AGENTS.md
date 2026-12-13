# VeriBrief — Agent Grounding & Engineering Rules

Repository rules for **VeriBrief** (Team Alpha Gambit — Solo Builder: Anshuman Singh). These constraints are non-negotiable across all phases.

## 1. Core Engineering & Product Laws

1. **Zero-Invention Rule (Core Product Law):** Never invent, assume, or silently fill in missing project requirements, page counts, timelines, or features. Unstated decisions MUST remain `Missing` / `[To be confirmed]`.
2. **Deterministic Verification:** Every `Confirmed` and `Unclear` item returned by the LLM MUST include a `verbatim_quote` verified programmatically against the raw user input string.
3. **Zero-Storage Privacy:** Never add a database or persist client messages on the server. All analysis is stateless and in-memory; client drafts live strictly in browser `localStorage`.
4. **No AI Slop:** No placeholder metrics, no fake testimonials, no generic purple/blue gradients, no unrequested marketing fluff, no unused components.
5. **Clean Commits:** Keep changes scoped strictly to the active phase.

## 2. Strict Neobrutalist Light-Mode Design Tokens

Strictly light mode only. **NO dark mode, NO gradients, NO glassmorphism, NO blurred shadows.**

- **Canvas background:** `#FAF9F6` (Warm Paper)
- **Card surface:** `#FFFFFF`
- **Neutral tag:** `#E5E7EB`
- **Primary ink & borders:** `#111111` (`2.5px`–`3px solid #111111`)
- **Hard offset shadow:** `box-shadow: 5px 5px 0px #111111;` (zero blur)
- **Primary accent:** `#FFE600` (Acid Yellow)
- **Semantic status colors:**
  - `CONFIRMED`: `#4ADE80` (Mint Green)
  - `UNCLEAR`: `#FBBF24` (Amber)
  - `MISSING`: `#F87171` (Coral Red)
- **Typography:**
  - Headings: `Space Grotesk`
  - Body: `Inter`
  - Badges, quotes, technical labels: `JetBrains Mono`
