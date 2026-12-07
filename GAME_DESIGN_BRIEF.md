# MODERN MAP GAME — Updated Project Brief & v1 Scope (v2.0)

**A geopolitical strategy & political-diplomatic simulation set on 11 March 1990 — trimmed for a realistic, playable first release.**

| Field | Detail |
| :--- | :--- |
| **Working Title** | Modern Map Game |
| **Concept & Direction** | Zoltán Tóth |
| **Engineering & Implementation** | Built directly in-workspace (replacing Lovable + TanStack Start plan) |
| **Distribution & Licensing** | 100% free, non-commercial (`CC BY-NC-SA 4.0` CShapes 2.0 + Natural Earth PD + GeoNames CC BY 4.0) |
| **Single Start Date (v1)** | 11 March 1990 (*The Collapse* — Lithuania's restoration declaration) |
| **Campaign Window (v1)** | 11 March 1990 – 31 December 2005 (with optional **Endless Sandbox** continuation) |
| **Playable Countries (v1)** | **Lithuania** and **Soviet Union (USSR)** — two tailored, asymmetric campaigns |
| **Platform** | Desktop-first web application (pure static SPA, single-player, local-first saves) |
| **Status** | Scope consolidated & trimmed for v1; existing 1990 geography package available in `modernmap_desktop/data/geography/` |

---

## 1. Core Philosophy (Preserved)

1. **Political & Institutional Freedom:** Within the USSR and Lithuania campaigns, the player is not railroaded into a single "correct" ideology. Reform, hardline crackdown, federal/confederal restructuring, market shock therapy, democratic socialism, or authoritarian survival are all playable—with systemic consequences.
2. **Neutral, Consequential Simulation:** No moral referee score. Repression, blockades, defaults, or radical reforms produce real economic, social, diplomatic, and stability outcomes.
3. **Autonomous World:** The world responds dynamically to the player's choices. Major powers and neighbors react to Lithuanian independence, Soviet reforms/crackdowns, and regional crises.
4. **Information Is Gameplay:** Dense, readable atlas cartography, clear decision previews, and genuine data tables matter more than flashy visual effects.
5. **Non-Negotiable Action Integrity Rule:**
   * Every gameplay button must mutate authoritative simulation state in a meaningful way (no decorative sliders, fake success messages, or arbitrary `+1` relationship farming).
   * Gameplay actions must show real costs, affected entities, immediate changes, and ongoing obligations.
   * No invented statistics presented as historical fact; missing or approximate data must be flagged honestly.
6. **No Conventional Win/Loss Screen:** The player defines success (survival, recognition, union preservation, prosperity, democratization, or transformation), though state collapse, coup removal, or annexation can end a run or force regime change.

---

## 2. Trimmed v1 Scope Decisions

To ensure v1 is genuinely playable, balanced, and finishable, the original multi-era global sandbox has been trimmed to a **focused 2-country 1990 experience** centered on **Extended Politics & Diplomacy**:

| Area | Original Broad Vision (Deferred) | Trimmed v1 Scope |
| :--- | :--- | :--- |
| **Start Dates** | 8 curated starts (1990–2026) + any custom date | **1 start date:** `11 March 1990`. |
| **Playable Roster** | All ~190 countries equally playable | **2 tailored campaigns:** **Lithuania** and **USSR**. |
| **Campaign Horizon** | 11 Mar 1990 – 31 Dec 2100 (110+ years) | **11 Mar 1990 – 31 Dec 2005** core arc + optional **Endless Sandbox** toggle. |
| **World Modes** | 3 separate modes (Historical / Dynamic / Sandbox) | **1 unified Dynamic Historical mode:** real 1990 starting state with condition- and probability-driven events that respond to player actions. |
| **Non-Player AI** | Full domestic budgets/elections for ~160 countries | **Tiered AI:** deep diplomatic/economic behavior for **~12–15 Tier-1 stakeholders** (USA, West/Unified Germany, UK, France, Poland, Latvia, Estonia, Ukraine, Belarus, Kazakhstan, China, Nordic states); lightweight macro drift for **Tier-2** rest of world. |
| **Sub-National Borders** | Freehand runtime polygon slicing + ~700 global regions | **Fixed Soviet Republic regions (15 republics)** + existing 1990 country/overlay borders. **No freehand polygon slicing.** |
| **Clock & Speeds** | 1×–50× (up to 50 days/sec), daily heavy ticks | **Pause, 1×, 2×, 5×, 10×** (1–10 days/sec). **Weekly** politics/diplomacy/conflict ticks; **Monthly** economy/population/AI ticks. |
| **Tech Stack** | Lovable + TanStack Start (SSR) + MapLibre `6.20.0` + raw GeoJSON | **Vite + React 19 + TypeScript + Tailwind CSS + MapLibre GL JS (v5.x)** static SPA (`$0` hosting), **TopoJSON** compiled map assets, **Vitest** headless simulation tests. |

---

## 3. Geography & Map Architecture

### 3.1 Existing Assets to Reuse
A validated 11 March 1990 geography dataset already exists in `modernmap_desktop/data/geography/`:
* `land-base.geojson` (Natural Earth 10m physical land, public domain)
* `political-boundaries-1990-03-11.geojson` (179 political features: CShapes 2.0 `CC BY-NC-SA 4.0` + 21 approximate Natural Earth microstates)
* `territorial-overlays-1990-03-11.geojson` (Lithuania declared-independence overlay, Namibia transition, Greenland, Hong Kong, Macau, Western Sahara)
* `lakes-water-1990-03-11.geojson`
* `entity-label-points.geojson`, `capital-points.geojson`
* `entity-registry-1990-03-11.json` (183 records, structured claims, sovereignty/administration metadata)
* `data-source-manifest.json`, `README-data.md`, `README-lakes.md`

### 3.2 v1 Map Improvements
* **Convert Runtime Geometry to TopoJSON:** Compile the GeoJSON layers (especially lakes and boundaries) into simplified **TopoJSON** so downloads are small, shared borders stay watertight, and MapLibre `setFeatureState` works smoothly.
* **Add 15 Soviet Republic Sub-Regions:** Add fixed republic-level boundaries inside the USSR (marked approximate where derived from post-1991 Natural Earth / CShapes outlines) so autonomy, secession, blockade, and independence treaties visibly redraw the map.
* **Atlas Presentation (v1):** Clean flat Mercator atlas view with Political & Terrain/Land styling, hover/selection highlighting, precomputed labels/capitals, antimeridian safety, and **1–2 real-data overlays** (e.g., Diplomatic Recognition / Stability).

---

## 4. Gameplay Systems (v1 Focus: Extended Politics & Diplomacy)

### 4.1 Extended Politics (Core System)
* **Multi-Axis State Model:** Independent policy & institutional dimensions (Economic Ownership: `State / Mixed / Private`; Civil Liberties; Centralization: `Unitary / Federal / Confederal / Decentralized`; Military Posture; Electoral & Executive Rules). Contradictory combinations are permitted and generate real systemic tensions.
* **Editable Parties & Factions:** Manage/reshape political parties and factions (e.g., Reformers, Party Hardliners, Nationalists/Sajūdis, Pragmatists). Players can shift party platforms over time—triggering support shifts, internal splits, defections, or new coalitions.
* **Distinct Transformation Paths:** Parliamentary/Supreme Soviet legislation, referendums, mass protests/strikes, authoritarian crackdowns, constitutional rewrites, and coups/revolutions—each using distinct mechanics rather than a single generic vote.
* **Excluded:** No individual minister portfolios, no national-priority queues, no per-citizen simulation.

### 4.2 Extended Diplomacy (Core System)
* **Concrete Diplomatic Instruments (No Leader Chat / No Fake Points):**
  * **Diplomatic Recognition / Non-Recognition** (central early-game lifeline for Lithuania; diplomatic pressure lever for the USSR).
  * **Economic Blockades, Embargoes & Sanctions** (with real impact on energy, goods, and GDP).
  * **Trade & Energy Agreements** (preferential supply, oil/gas transit, price terms).
  * **Financial Aid, Loans & Debt Relief**.
  * **Security Guarantees, Alliances & Ultimatums**.
  * **Independence, Border & Union Treaties** (recognizing or negotiating status/transfer of the 15 Soviet republics).
* **International Blocs & Treaties:** Functional membership, obligations, suspension, and exit for key 1990–2005 institutions (**Warsaw Pact, Comecon, UN, EC/EU, NATO**, and a negotiable **New Union Treaty**).
* **Deferred to v1.5+:** Full 8-tier custom supranational union/federation legislature builder.

### 4.3 Lean Economy, Supply & Population (Supporting System)
* **Macro Fiscal & Transition Loop:**
  * Indicators: **GDP, GDP Growth, Inflation / Consumer Shortages, Unemployment, Treasury, Sovereign Debt** (with realistic **Default** consequences—borrowing lockouts, currency shock, political instability).
  * Player Controls: **Tax Rate**, **4 Budget Levers** (Public Services/Welfare, Infrastructure/Living Standards, Military/Security, Subsidies/Transition), and **3-Level Ownership** (`State / Mixed / Private`).
* **Strategic Supply:** Broad **Energy/Fuel** and **Food/Consumer Goods** balances—directly disrupted by Moscow blockades, Comecon collapse, or trade shifts.
* **Aggregate Population & Infrastructure:** National/republic population totals, unemployment/living-standards pressure, and **1–2 summary Infrastructure / Living Standards grades** (rather than 11 separate S–F grades).
* **Deferred to v1.5+:** 8-sector breakdown, named companies, Housing Market subsystem, 11 individual S–F infrastructure grades, climate/disasters.

### 4.4 Lean Automatic Military & Crises
* **Automatic Conflict & Loyalty:** Overall **Military Power**, **Readiness**, and **Security/Army Loyalty** (critical for whether forces obey domestic crackdown orders or support a coup). Secession/border conflicts resolve automatically from strength, readiness, terrain, supply, and allies—no tactical unit movement.
* **Nuclear Deterrence:** Represented as a high-stakes strategic deterrence & loose-nuke crisis factor for USSR/USA, not a stockpile-management or power-plant accident minigame.
* **Events & Notifications:** Condition-triggered + probabilistic crises (blockade escalation, January 1991 Vilnius-style flashpoints, August coup risk, Warsaw Pact/Comecon dissolution, Western aid/recognition, Gulf War oil shock, German reunification) with interconnected economic/political fallout and configurable auto-pause notifications.
* **Permanently Excluded:** Dedicated espionage/spy networks, tactical battles, tech trees.

---

## 5. Technical Architecture & Build Plan

### 5.1 Application Stack
* **Frontend:** Pure **Vite + React 19 + TypeScript + Tailwind CSS** static SPA (no SSR server required; `$0` static hosting).
* **Map Renderer:** **MapLibre GL JS (v5.x)** reading local compiled TopoJSON/GeoJSON sources with `promoteId` and explicit overlay hit priority.
* **Simulation Engine (`src/sim/`):** Pure TypeScript with **zero** React or MapLibre imports. Deterministic fixed-step clock (`1×–10×`), throttled UI snapshots, and clean Web Worker compatibility.
* **Testing:** **Vitest** for unit tests and multi-year headless simulation runs (verifying stability, budgets, treaties, and event chains without `NaN` or runaway spirals).
* **Persistence:** **IndexedDB** manual save slots + rolling autosave + versioned **JSON export/import** + pause-on-load safety.

### 5.2 Revised Build Sequence
1. **Phase 1 — Data & Pure Simulation Core:**
   * Convert existing `modernmap_desktop/data/geography/` files into runtime TopoJSON + add the 15 Soviet Republic outlines.
   * Build verified 11 March 1990 starting dataset for Lithuania, USSR (+15 republics), and ~15 Tier-1 countries (with transparent source/approximation notes).
   * Implement and Vitest-verify the pure TS simulation engine (clock, extended politics, extended diplomacy, macro economy/supply, Tier-1/Tier-2 AI, 1990–2005 dynamic flashpoints).
2. **Phase 2 — Atlas Map & Campaign Shell:**
   * Scaffold Vite + React + TypeScript + Tailwind + MapLibre GL JS v5.x.
   * Render 1990 world, Lithuania overlay, 15 USSR republic regions, labels/capitals, search, fly-to, and country/republic inspector.
   * Wire top bar (date, pause, `1×–10×` speeds), main menu, and IndexedDB save/load/JSON export.
3. **Phase 3 — Full Playable v1 Loop & Polish:**
   * Build Politics, Diplomacy, Economy/Budget, and Notification/Event panels strictly adhering to the Action Integrity checklist.
   * Run full 1990–2005 playtests for both **Lithuania** and **USSR** paths and fix balance/UX rough edges.
4. **Phase 4 — Post-v1 Expansions (One Module at a Time):**
   * Additional tailored 1990 countries (Yugoslavia, West Germany, South Africa, Iraq, USA, China).
   * Housing market, 8-sector economy, 8-tier custom federation builder, World History/Observatory, and Scenario Editor.

---

## Appendix: Non-Negotiable Action Integrity Checklist
Before shipping any UI control, verify:
- [ ] Is this a gameplay action, information control, or navigation?
- [ ] If it is an action, does it mutate authoritative `src/sim/` state?
- [ ] Are costs, prerequisites, and failure conditions real and enforced?
- [ ] Are affected countries, republics, blocs, and treaties explicitly tracked?
- [ ] Are immediate effects separated from ongoing/delayed consequences?
- [ ] Can the resulting state be cleanly saved to IndexedDB / exported to JSON and restored?
- [ ] Does the UI preview expected impacts honestly without fabricating certainty?
