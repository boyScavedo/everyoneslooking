> **How this report is used.** This is the team's revised design report, kept as it was written on 2026-12-22. It is a reference and not the rules: the rules are in [GAME.md](GAME.md), and where the two differ, GAME.md wins. Which parts were taken and which were not is in the table "Design report v2" in [DECISIONS.md](DECISIONS.md).

# EVERYONES LOOKING
## Design Review & Revised Master Report

**Project Name:** Everyones Looking
**Genre:** Life Simulation / Narrative Adventure / Emotional Experience
**Dimension:** 2.5D
**Document Type:** Critical analysis + revised design incorporating review recommendations
**Status:** v2.0 — Post-review revision

---

# PART A — DESIGN REVIEW (What Changes and Why)

This section records the outcome of a full design review. Each decision below is either **KEEP** (core strength, protect it), **CUT/DEFER** (scope risk or redundancy), **REVISE** (right idea, wrong execution), or **ADD** (missing piece identified in review).

---

## A.1 KEEP — The Pillars (Do Not Touch)

| Pillar | Why It Matters |
|---|---|
| **Grey-to-Colour World Transformation** | The game's true innovation. Emotion is communicated through the environment itself, not bars and numbers. Every other feature must serve this loop. |
| **The Eyes of the World** | Turns perceived judgment into a gameplay *state* (audio swell, NPC attention, camera focus, visual distortion) instead of a dialogue topic. This is the mechanical identity of the game. |
| **Quiet Achievements** | "You showed up for yourself today." Cheap to build, emotionally precise, and thematically load-bearing. |
| **Design Principles (no linear progress, no universal success, rest is valuable, responsible mental-health representation)** | This is the game's conscience. Every feature must be checked against it. Without it, the game will accidentally contradict its own message. |
| **Interconnected emotional statistics** | The sleep → energy → stress spiral is mechanically true to lived experience and creates organic cause-and-effect. |

---

## A.2 CUT / DEFER — Redundant or Out-of-Scope Systems

| Feature (Original Section) | Verdict | Reasoning |
|---|---|---|
| **Mood Points — third currency (9.2)** | **CUT** | Adds bookkeeping, adds nothing. Mood is already expressed through stats and the environment. Two currencies become one. |
| **Memory Garden (18)** | **DEFER (Level 3)** | A fourth reward/visual-progression system on top of world colour, emotional memories, and quiet achievements. The main world already *is* the garden. |
| **Weather system (21)** | **DEFER** | The document itself states weather "should not represent happiness or sadness" — which means it serves no emotional purpose in this game. Pure ambient cost. |
| **Two Perspectives: Perception vs Reality (19)** | **DEFER / RARE SCRIPTED MOMENT ONLY** | Technically brutal (same scene rendered twice with different presentation) and narratively risky: explicitly showing "nobody was judging you" can feel dismissive of real social experiences. The Eyes mechanic already teaches this lesson implicitly. If ever used, as one hand-authored scene maximum. |
| **Multiple Personal Journeys taxonomy (22)** | **REVISE → philosophy only** | Keep the *idea* (no good/bad ending binary), but drop the formal 5-journey tracking system. The ending already emerges naturally from stats, relationships, and world colour. |
| **Ten-system technical architecture (24)** | **REVISE → 5 systems** | Systems 3, 6, 7, 8 (Events, Emotion, Progression, Consequence) are all the same operation: read state → apply modifiers → write state. Consolidate into: **World / Player-Emotion / Events / NPC-Dialogue / Persistence.** |

---

## A.3 REVISE — Right Idea, Changed Execution

### A.3.1 Currency Consolidation
- **Before:** Growth Points, Mood Points, Connection Points.
- **After:** **Growth Points (GP)** only. Relationships are tracked through the existing 6-stage relationship ladder (Stranger → Acquaintance → Familiar → Friend → Close Friend → Trusted Companion) plus remembered interactions — not a point meter. This directly serves the principle "not everything needs measurable achievement."

### A.3.2 Eyes of the World — From Observation to Participation (KEY CHANGE)
- **Before:** The Eyes mechanic plays out while the player *watches* and picks a thought interpretation.
- **After:** The Eyes mechanic is an **active encounter the player works through physically**:
  1. Trigger (enter crowded room, make a mistake, speak up).
  2. The world destabilizes (NPC attention, amplified sound, tunnel vision, heartbeat audio).
  3. The player performs a **grounding interaction** — a simple physical rhythm mechanic (breathing timing, tapping a pattern, focusing on environmental details by moving a cursor/character gaze) — to bring the world back to normal.
  4. Internal Voice offers interpretations during/after, shaping Confidence and Stress outcomes.
- **Why:** The difference between *observing* anxiety and *working through* anxiety is the difference between this game and every other mental-health narrative. The breathing exercise buried in optional Section 16 is promoted to a **core verb**.

### A.3.3 Resistance Model — "Sticky Grey" Instead of Punishment
- **Problem identified in review:** "Avoid excessive punishment" is correct, but a frictionless game is a screensaver. The original document never defines what resists the player.
- **Solution:** **The world is sticky, not punishing.**
  - High Stress / Low Confidence doesn't remove options — it makes high-effort options *cost more* (more Energy, more Social Energy) or appear greyed/muted.
  - Low stats shrink the radius of comfort: distant NPCs are harder to approach; the colour saturation of available choices literally dims.
  - No fail state, no lost progress. Difficulty days are slower days, not blocked days.
- **Why:** Mechanically true to the theme. Being anxious doesn't remove your choices — it raises their price.

### A.3.4 NPC Scope — Depth Over Breadth (CRITICAL RISK)
- **Problem identified:** Section 12 promises NPCs with schedules, moods, memories, and procedural contextual dialogue. If NPCs feel robotic or repetitive, the entire social pillar collapses and the game reads as preachy. This is the single biggest execution risk in the document.
- **Solution:** For MVP — **one NPC, done exceptionally well.** A single believable, memory-holding, schedule-having character beats five shallow ones. Named, recurring, with visible remembered callbacks ("You helped me last week — I noticed you were quiet today."). Additional NPCs are Level 2, each built to the same depth standard.

---

## A.4 ADD — Missing Pieces Identified in Review

| Addition | Rationale |
|---|---|
| **Core gameplay verb defined** | The original document never states what the player *does* minute-to-minute. Revised core verbs: **move, talk, choose, ground** (the grounding interaction). |
| **Session length & pacing spec** | Undefined in original. Revised: one in-game day = **15–20 real minutes**, ~4–6 meaningful decision beats per day. Event density and save cadence depend on this number. |
| **Friction/tension definition** | Covered by "Sticky Grey" model (A.3.3). |
| **Privacy guarantee, stated prominently** | Free-text journaling (if kept at Level 2) must be local-only with an explicit guarantee, not a footnote. |
| **Design Principles checklist as a dev gate** | Every new feature must pass the 10 principles in Section 27 of the original document before implementation. |

---

# PART B — REVISED MASTER DESIGN

## 1. Core Identity (Unchanged)

A 2.5D life simulation where the world begins grey and regains colour through accumulated everyday experiences — not through eliminating problems, but through learning to participate in life again.

**Central message (unchanged):** *Life does not become colourful because every problem disappears. It becomes colourful because we gradually learn to participate in, appreciate, and reconnect with life.*

## 2. The Five Systems (Revised Architecture)

1. **World System** — 2.5D environments, the five colour stages (Numb → Flickering → Awakening → Blooming → Flourishing), lighting, location unlocks.
2. **Player-Emotion System** — Energy, Stress, Confidence, Motivation, Social Energy (Connection handled via relationship stages, not a meter). Stat interactions produce virtuous/vicious cycles; the Sticky Grey model translates stats into option costs and presentation.
3. **Event System** — Daily procedural events drawn from location, stats, relationship state, uncompleted responsibilities, and event history.
4. **NPC-Dialogue System** — One deeply-simulated NPC at MVP; contextual dialogue; persistent memory; Inner Voice generation from current emotional state and history.
5. **Persistence System** — Save/load, event history, relationship memory, milestones.

## 3. Core Gameplay Loop (Revised)

EXPLORE WORLD (grey, current stage)
→ DAILY EVENTS fire (stat- and history-driven)
→ PLAYER DECIDES (options cost-scaled by Sticky Grey)
→ EYES OF THE WORLD may trigger
→ PLAYER GROUNDS (rhythm/focus mechanic to settle the world)
→ INNER VOICE interpretation choices (Confidence/Stress effects)
→ NPC INTERACTION (contextual, remembered)
→ DAY ENDS → stats settle, GP awarded, Quiet Achievements checked
→ WORLD COLOUR updated (long-term progress only)
→ NEXT DAY generated

**Session target:** one in-game day ≈ 15–20 minutes.

## 4. Signature Mechanics (Revised Priority)

1. **Eyes of the World + Grounding** — the signature encounter, now participatory.
2. **Inner Voice** — contextual internal dialogue; choices include non-positive interpretations (never forced optimism).
3. **Grey-to-Colour Transformation** — long-term accumulated progress; bad days may dim the day, never erase progress.
4. **Quiet Achievements** — small, subtle, sincere recognition.
5. **Persistent NPC Memory** — the world remembers (one NPC at MVP depth).

## 5. Progression & Rewards (Revised)

- **Growth Points (GP):** the only currency. Earned by showing up — assignments, meals, walks, hard conversations, attended appointments. Spent on activities, locations, customisation.
- **Relationships:** stage-based (6 stages), advanced through meaningful interactions, not point accumulation.
- **Quiet Achievements:** trigger subtle animations + one-line messages; may plant small permanent colour details in the world (replacing the Memory Garden's function with zero extra systems).
- **Emotional Memories:** significant moments are stored and can resurface contextually when revisiting locations ("You remember sitting here that evening...").

## 6. Coping Verbs (Promoted to Core)

| Verb | Form | Use |
|---|---|---|
| **Ground** | Breathing/timing rhythm interaction | Core counterplay during Eyes of the World encounters; also usable voluntarily in Safe Space |
| **Break Down** | Split a task into sub-steps in a UI | Makes overwhelming responsibilities mechanically manageable |
| **Reach Out** | Send a message to the NPC | Social support, asynchronous replies |
| **Rest** | Decline/postpone without penalty | Boundary-setting; recovers Social Energy |

## 7. Safe Space (Retained, Simplified)

A personal location (bedroom/balcony) with low-stakes activities: music, drawing, sitting, watering plants. No GP. Purpose: demonstrates that rest needs no justification.

## 8. Therapy (Unchanged — Off-Screen)

Optional, never penalised, never an instant cure. Attend → transition → return → "You feel a little lighter today." + GP.

## 9. What the Ending Looks Like (Revised)

No win/lose. The ending reflects accumulated decisions: world colour stage, relationship depth, milestones. A fully colourful world is **not** required for a meaningful ending — the design principles guarantee this in code, not just in intent.

---

# PART C — DEVELOPMENT PRIORITIES (Revised)

## LEVEL 0 — HACKATHON MVP (One Complete Emotional Journey)

Build strictly in this order. Each step is demoable on its own.

1. Grey 2.5D world + **one** colour-shift payoff moment (the hook).
2. **Eyes of the World** sequence (the signature).
3. **Grounding interaction** inside that sequence (the participation).
4. **Inner Voice** choices during the sequence (the interactivity).
5. One deeply-written **NPC** with a remembered callback (the relationship).
6. Stat loop → end-of-day **world update** (the consequence).
7. **Quiet Achievement** message (the emotional button).
8. **Reflection screen** closing the demo (the meaning).

## LEVEL 1 — Full Core Loop
- Multiple daily events with consequences
- Sticky Grey cost model
- Safe Space + coping verbs
- Save/persistence
- Basic dynamic audio tied to Eyes encounters

## LEVEL 2 — Emotional Depth (original Level 2, minus cuts)
- Additional NPCs (each at MVP depth standard)
- Therapy event chain
- Emotional memories
- End-of-day journaling (local-only, clearly private)
- Social Energy tuning

## LEVEL 3 — Deferred From Original Document
- Perception-vs-Reality scripted scene (one, hand-authored, if ever)
- Memory Garden (only if the main-world colour system proves insufficient as a milestone metaphor)
- Weather (cosmetic only)
- Larger world, complex event generation, advanced audio layers

---

# PART D — FINAL VERDICT

**Original document:** A genuinely distinctive concept whose biggest enemy is its own ambition — it describes a 3-year indie game, but its soul lives in three systems (world colour, the Eyes mechanic, quiet achievements) that could carry a hackathon demo alone.

**Revised design:** Same soul, smaller body. One currency instead of three. One deep NPC instead of five shallow ones. Grounding promoted from optional minigame to core verb. "Punishment" replaced with "sticky grey" friction that is mechanically true to anxiety. Everything else deferred without losing a single thematic idea.

**The one-line design rule for every future decision:** *Does this feature help the player feel that participating in life — imperfectly, slowly, at their own pace — is worth it? If yes, keep it simple. If no, cut it.*

---

*End of Revised Master Report v2.0*
