# Marzban / NATIONCRAFT — Real-Time Simulation Engine Architecture

**Status:** Engine shell implemented in observation mode; gameplay systems not migrated yet  
**Selected time model:** Hybrid — continuous clock with discrete system cadences  
**Repository:** `andromAI/NATIONCRAFT`

## 1. Architectural goals

The engine will become the single authority for simulation state and time. UI modules render state and submit commands; they must not independently change treasury, population, production, ownership, diplomacy, or the simulation clock.

Core requirements:

- One canonical world state, with validated mutations.
- A deterministic fixed-step simulation clock independent of browser rendering.
- Pause, resume, and speed controls.
- Explicit command validation and result reporting.
- Ordered simulation systems with documented dependencies.
- Event log and reproducible save/load.
- Offline-first operation; online games later use a server-authoritative version of the same simulation contract.
- Incremental migration that preserves the current game while replacing duplicate state and timers safely.

Non-goals for the first engine milestone: a complete new UI, replacing Supabase authentication/lobby, or implementing every proposed gameplay system at once.

## 2. Findings from the current repository

The current project is a browser-based game with a large `index.html`, classic JavaScript feature files, Supabase-backed login/lobby and online features, and browser-local persistence.

Observed integration constraints:

- The existing game exposes global data such as `D`, `R`, `N`, `me`, `turn`, `target`, `sel`, and UI functions. The engine must initially adapt to these rather than assume a clean rewrite.
- `industry.js`, `expansion.js`, `features.js`, `embassy.js`, `religion.js`, `war.js`, and `live.js` contain their own local state and/or interval-based turn polling.
- Several modules write to `localStorage` independently. Some national management panels also keep separate treasury, turn, or policy values, creating a risk of conflicting values.
- The current `#next` control advances legacy turn-oriented logic. Real-time mode must replace this as the clock authority, while retaining a temporary compatibility adapter during migration.
- `online.js` and `auth-lobby.js` handle identity, lobby/chat/resolution functionality; they are not yet a server-authoritative shared-world simulation.

These findings mean the first implementation must be an integration layer and migration, not a blind rewrite of every feature.

## 3. Target architecture

Use a small namespaced engine compatible with the existing script-based app. Avoid requiring a bundler or converting all files to ES modules in the first migration.

Proposed namespace:

```js
window.NC = window.NC || {};
NC.Engine
NC.World
NC.Commands
NC.Events
NC.Persistence
NC.Clock
NC.Systems
NC.Adapters
```

Target flow:

```text
UI / map / feature panels
        |
        v
Command API (validate permissions, ownership, costs, arguments)
        |
        v
World State <----> Event Bus / Event Log
        |
        v
Simulation Scheduler (fixed step, ordered systems)
        |
        v
Derived metrics + snapshots
        |
        v
Persistence adapter (local now; server authority for online later)
```

The UI must never become the source of truth. A button asks the command API to perform an action; the engine validates and applies it, then emits events for the UI to render.

## 4. Real-time clock and pause model

### 4.1 Fixed simulation step

Use a fixed simulation step (initial target: 1 simulated simulation-minute per engine tick) driven by an accumulator. Browser rendering uses `requestAnimationFrame`, but rendering frequency does not determine economic or demographic outcomes. The clock is continuous and pausable; gameplay systems execute only at their declared discrete cadences. This is the hybrid model defined in `docs/GAME_DESIGN_SPEC.md`.

Clock properties:

- `paused: boolean`
- `speed: 0 | 1 | 2 | 4 | 8` (0 means paused)
- `simTime`: canonical simulated timestamp / elapsed simulation minutes
- `tick`: monotonically increasing integer
- `lastWallTime`: last real elapsed-time sample
- `accumulator`: unprocessed simulation time
- `stepMinutes`: fixed simulated minutes per tick

Initial speed labels can be 1x, 2x, 4x, 8x. A separate pause button sets speed to zero. Speed changes affect only how quickly simulation time advances, not the result of an individual tick.

### 4.2 Catch-up and browser suspension

- Clamp real elapsed time after tab suspension to a safe maximum; do not suddenly process hours of economy on a phone returning from background.
- Offline mode may offer a deliberate “continue elapsed time” policy later; default is to pause when the page is hidden.
- Limit the number of simulation steps per browser frame to protect responsiveness. Carry remaining accumulator forward.
- Never use one independent `setInterval` per gameplay module.
- Use a single scheduler and a single ordered tick pipeline.

### 4.3 Time units and cadence

The engine clock advances in fixed one-minute simulation steps. Systems declare their cadence and run only when due. This separation between continuous clock advancement and discrete system execution is the defining hybrid rule:

| System | Initial cadence |
|---|---|
| Clock, scheduled actions, temporary modifiers | Every simulation minute |
| Resource production and consumption | Every simulation hour |
| Power/water balance | Every simulation hour |
| Logistics and deliveries | Every 6 simulation hours |
| Market price clearing | Every 24 simulation hours |
| Employment and household demand | Every 24 simulation hours |
| Budget, tax settlement, interest | Every 24 simulation hours |
| Population and migration aggregates | Every 7 simulation days |
| Research progress | Every 24 simulation hours |
| AI strategic planning | Every 24 simulation hours |
| Diplomacy deadlines and votes | At scheduled deadline |
| News aggregation and rankings | Every 24 simulation hours |

Cadences are design defaults, not hard-coded assumptions. A system's cadence must be configurable and testable.

## 5. Canonical world state

The first version should normalize the data already present instead of immediately changing every UI data structure.

Proposed top-level state:

```js
{
  schemaVersion: 1,
  gameId: "...",
  mode: "offline" | "online",
  clock: { tick: 0, simTime: 0, paused: true, speed: 1 },
  activePlayerId: null,
  activeCountryId: null,
  countries: {},
  provinces: {},
  companies: {},
  markets: {},
  projects: {},
  treaties: {},
  conflicts: {},
  research: {},
  events: [],
  commandQueue: [],
  rng: { seed: 123456789, state: 123456789 },
  meta: { createdAt: "...", updatedAt: "..." }
}
```

Entity IDs must be stable and must not depend on array position. Existing country/province indices can be mapped through a one-time adapter until the data migration is complete.

### 5.1 Country state

A country record should contain:

- Identity: stable ID, ISO-like code where available, display name, flag reference.
- Ownership/control references for provinces.
- Treasury, income, expenses, debt, reserves and currency indicators.
- Population aggregates and social indicators.
- Policies, government and institutions.
- Resource stocks, production and consumption.
- Industry, infrastructure and research references.
- Foreign relations, treaties and memberships.
- AI profile and strategic goals for AI-controlled countries.

### 5.2 Province state

- Stable ID, country owner ID, name, map geometry/reference.
- Population, workforce and employment.
- Resource deposits and extraction rates.
- Facilities and infrastructure references.
- Local output, demand and utility balance.
- Development, stability, satisfaction and environmental indicators.

### 5.3 Avoid duplicate derived values

Values such as GDP, unemployment, market share, national totals and rankings should be derived from authoritative inputs or refreshed by named systems. Do not maintain multiple independently editable copies of the same metric.

## 6. Command system

Every player or AI action becomes a command with a common envelope:

```js
{
  id: "unique-command-id",
  type: "industry.build",
  actorId: "player-or-ai-id",
  countryId: "country-id",
  payload: {},
  issuedAtTick: 0,
  status: "pending"
}
```

Command lifecycle:

1. Parse and validate shape.
2. Verify actor, game mode, ownership and permissions.
3. Verify prerequisites, costs, capacity and cooldowns.
4. Apply changes atomically.
5. Emit success/failure result and domain events.
6. Persist the resulting state or command log.

Initial command families:

- `clock.pause`, `clock.resume`, `clock.setSpeed`
- `industry.build`, `industry.upgrade`, `industry.close`
- `economy.setPolicy`, `economy.trade`, `economy.issueBond`
- `infrastructure.startProject`, `infrastructure.cancelProject`
- `research.start`
- `diplomacy.proposeTreaty`, `diplomacy.acceptTreaty`
- `government.setPolicy`
- `player.selectCountry`

Commands must be idempotent where possible: retrying the same command ID must not charge the player twice or create duplicate buildings.

## 7. Simulation systems and execution order

Each system implements a small contract:

```js
{
  id: "economy.market",
  cadenceMinutes: 1440,
  priority: 50,
  run(context) { /* mutate only through engine-approved state APIs */ }
}
```

Initial ordered pipeline:

1. Apply due scheduled commands and modifiers.
2. Calculate resource extraction and production.
3. Calculate intermediate goods and industrial production.
4. Balance electricity, water and other utilities.
5. Resolve logistics and deliveries due at this tick.
6. Clear market supply and demand; calculate prices.
7. Calculate household demand, employment and wages.
8. Settle taxes, government income, expenses and debt interest.
9. Advance infrastructure and industrial projects.
10. Advance research.
11. Update population/social aggregates when due.
12. Process diplomacy, treaty and international-organization deadlines.
13. Run AI planning at its cadence and enqueue future commands.
14. Generate events, news and derived indicators.
15. Create snapshot/checkpoint when due.

System ordering and dependencies must be explicit. A system may not depend on which script happened to load first.

## 8. Event system

Events are immutable records describing completed facts, for example:

- `facility.built`
- `production.completed`
- `market.priceChanged`
- `budget.dailySettled`
- `project.progressed`
- `treaty.signed`
- `population.weeklyUpdated`
- `crisis.started`

Each event contains an ID, type, simulation time, tick, actor, entity references and a compact payload. UI modules subscribe to events; they do not poll the entire world every few hundred milliseconds.

Events also feed the news timeline, audit history, achievements and debugging tools.

## 9. Persistence and recovery

### Offline first

- Store versioned snapshots in IndexedDB (preferred for larger worlds); use localStorage only for small UI preferences and migration flags.
- Save on important commands, periodic checkpoints, pause, and page lifecycle events.
- Keep a bounded command/event journal since the last snapshot.
- Validate schema version on load and run explicit migrations.
- If a save is corrupt, preserve it for recovery instead of silently overwriting it with defaults.

### Online later

Supabase remains suitable for authentication, profiles and lobby metadata. For a shared live simulation, clients must not independently author the authoritative world state.

Online architecture should introduce a trusted server-side simulation coordinator (for example a Supabase Edge Function or another server runtime) that:
- checks membership and country ownership,
- accepts and validates commands,
- advances the authoritative clock,
- stores snapshots and event/command records,
- broadcasts committed state changes.

Never put a Supabase service-role key in browser code. Realtime subscriptions are for receiving committed updates, not granting authority to clients.

## 10. AI architecture

AI countries use the same command API and simulation rules as human players.

Separate AI into:
- Strategic planner: long-term goals and priorities.
- Economic planner: budget, production, trade and infrastructure.
- Domestic planner: services, employment and stability.
- Diplomatic planner: relations, treaties and votes.
- Evaluator: compares expected benefits, costs, risks and available resources.

AI planning runs at a slower cadence than hourly production. It should have bounded computation, deterministic tie-breaking and configurable difficulty/personality. AI must not directly mutate world state.

## 11. Proposed source layout

Keep the existing entry point working during migration. Add the engine as classic scripts first:

```text
engine/
  core.js              # namespace, lifecycle, validation helpers
  clock.js             # fixed-step clock, pause and speed
  world.js             # canonical state and entity access
  commands.js          # command registry and validation
  events.js            # event bus and immutable event log
  scheduler.js         # ordered systems and cadence management
  persistence.js       # IndexedDB snapshots and migrations
  rng.js               # seeded deterministic random generator
  adapters/
    legacy.js          # maps D/R/N/me/turn and legacy saves
    supabase.js        # later online transport; no client authority
  systems/
    resources.js
    industry.js
    utilities.js
    logistics.js
    market.js
    population.js
    government.js
    infrastructure.js
    research.js
    diplomacy.js
    ai.js
    events.js
  tests/
    clock.test.js
    commands.test.js
    economy.test.js
    save-load.test.js
```

The exact filenames may be adjusted after the first implementation pass, but responsibilities should remain separate.

## 12. Migration plan

### Phase 0 — Baseline and compatibility
- Record current game behavior and identify the canonical country/province structures.
- Map all legacy keys and global variables.
- Identify duplicate treasury, turn, industry, province and policy state.
- Add a feature flag so the old game remains usable during engine development.

### Phase 1 — Engine shell
- Add namespace, world adapter, clock, scheduler and pause/speed controls.
- Run in observation mode first: engine reads legacy state but does not mutate it.
- Add diagnostics showing tick, simulation time, speed, paused state and registered systems.

### Phase 2 — First authoritative systems
- Move one narrow vertical slice first: treasury + one industrial facility + resource stock + market sale.
- Route construction through commands.
- Move production and settlement into the scheduler.
- Remove the corresponding localStorage ownership and interval polling only after parity tests pass.

### Phase 3 — Expand in dependency order
- Resources and utilities.
- Industry and logistics.
- Market and national budget.
- Population and public services.
- Infrastructure and research.
- Government, diplomacy and international institutions.
- AI.
- Abstract conflict and recovery systems.

### Phase 4 — Save migration and online authority
- Migrate old local saves into versioned world snapshots.
- Add multiplayer command submission and server-authoritative ticking only after offline determinism and save/load are stable.

### Phase 5 — Remove legacy clock
- Replace the old `#next` turn behavior with pause/resume/speed controls.
- Remove duplicate `setInterval` polling from migrated modules.
- Keep a compatibility adapter only for features not yet migrated.

## 13. Acceptance criteria

The engine shell is not considered complete until:

- Pause freezes all simulation systems, not just the animation.
- Resume advances simulation time without a large catch-up burst.
- 1x and 4x produce equivalent results for the same number of simulation ticks.
- Backgrounding a mobile browser does not cause an uncontrolled time jump.
- The same command ID cannot spend money twice.
- Invalid commands leave state unchanged.
- Save/load preserves clock, state, RNG state and pending scheduled work.
- One facility produces exactly once per due tick.
- UI refresh rate does not alter simulation outcomes.
- Every registered system declares cadence, order and state dependencies.
- Legacy and engine values can be compared during migration.
- Online clients cannot directly commit authoritative world mutations.

## 14. First implementation milestone

Build only the engine shell, not the entire economy:

1. `engine/core.js`
2. `engine/clock.js`
3. `engine/events.js`
4. `engine/scheduler.js`
5. `engine/world.js` with read-only legacy adapter
6. A small pause/speed/diagnostics panel
7. Tests for clock pause, speed, tab suspension and deterministic tick count

After this milestone is stable, migrate the industrial vertical slice. This keeps the project testable and avoids breaking all existing game features at once.


## 17. Initial engine shell implementation

The first executable shell is now present under `engine/` and is loaded by `index.html` after the existing gameplay modules. It includes the clock, event bus, scheduler, read-only world snapshot, legacy adapter, compact control panel, and basic diagnostics tests.

Safety boundary for this milestone:

- The engine runs in `observation` mode and does not own or mutate gameplay values.
- The clock starts paused; the player explicitly resumes it.
- The browser tab becoming hidden pauses the simulation to avoid background catch-up.
- Speed choices are 1×, 2×, 4×, and 8×; one simulation minute is one wall-clock second at 1×.
- The UI includes an on-demand engine test report. These are API/structure checks, not a substitute for browser integration testing.
- No legacy turn timers or gameplay systems have been migrated yet.

The industrial system has since been expanded into a complete resource and production module. It models province deposits, extraction, power and water utilities, intermediate processing, finished goods, workforce demand, maintenance, pollution, dynamic prices, imports/exports and supply contracts. Hourly production and daily market settlement run through the central scheduler. Legacy inventory, facilities and contracts are migrated where possible. The player treasury and industry save still use legacy N[me] and localStorage adapters, so this is not yet a fully canonical or server-authoritative economy.

Next acceptance gate: verify that pause freezes industrial production, one simulated day triggers exactly one production pass, and the legacy turn button no longer triggers an additional industrial pass. Browser integration testing is still required.


## 18. Industrial vertical slice — first scheduler integration

- `industry.js` registers `industry.production` with the central scheduler at a cadence of 1,440 simulation minutes (one simulation day).
- Production is skipped when there is no valid player treasury or no player-owned province.
- The former independent 650 ms polling loop tied to the legacy turn counter has been removed, preventing double production from both clocks.
- Existing facility recipes, inventory, contracts, and UI remain in place for compatibility.
- This is a transitional integration: treasury mutation remains through legacy `N[me]`, and industry persistence remains in localStorage. Canonical world commands, IndexedDB persistence, and online authority are future milestones.


## 19. Full industry and raw-materials implementation

The legacy industry panel is replaced by a unified industrial simulation module.

- Resource catalog covers mineral ores, fossil energy, agricultural and biological inputs, utilities, intermediate materials and finished goods.
- Each province receives a deterministic deposit profile, stored per game save; extraction consumes finite deposits.
- The facility catalog covers mines, oil and gas fields, farms, fisheries, renewable and thermal power, water treatment, smelting, refining, chemicals, fertilizer, cement, electronics, batteries, machinery, vehicles, appliances, food, paper, textiles, glass and recycling.
- Recipes consume input stock and utilities before output is added; facilities operate only while their province remains owned and the facility is active.
- Hourly extraction, utilities and industrial processing are scheduled at 60 simulation minutes. Daily market pricing, contract fulfillment, automatic surplus exports and maintenance settlement run at 1,440 simulation minutes.
- The panel provides resource inventory, construction, facility management, market trading, contracts, environmental indicators and event history.
- Old industrial facility identifiers, the legacy fridge inventory key and existing contract records are migrated to the new catalog.
- Transitional constraints: the player treasury is still the legacy country gold field and industrial persistence remains localStorage. This commit does not claim multiplayer authoritative synchronization or browser end-to-end verification.


## 20. National economy and global market integration

The national economy module is loaded by the engine core before the simulation clock starts. It is registered as `economy.daily` at 1,440 simulation minutes with priority 80, after hourly industrial production and the industrial daily settlement.

The module includes:

- National GDP estimates with agriculture, industry, services and household activity components, growth history, unemployment, inflation, consumer price index, and a simulated exchange-rate index.
- Fiscal policy: tax rate control through the existing game tax variable, configurable budget shares for welfare, infrastructure, education, health, defense and research, public revenue and spending, and daily fiscal balance.
- Public debt and bond issuance/repayment, a policy interest rate, credit indicator, and debt-service costs. Fiscal deficits first draw available treasury funds; only the unfunded remainder increases public debt.
- A global commodity market covering the full industrial resource catalog, including energy, ores, precious/critical minerals, agriculture, industrial inputs and manufactured goods. Prices respond to aggregate simulated supply/demand with bounded daily volatility and are synchronized back into the industrial inventory/contract price table.
- The existing global company exchange is advanced once per simulated day through a narrow bridge. Its legacy Next-turn callback is suppressed while the central economy is active, so company quotes and the commodity market share the real-time clock.
- International trade routes that require an existing in-game trade agreement. Routes have daily capacity derived from controlled territory, ports, roads and logistics investments. Imports and exports settle against both countries' treasuries: the player's industrial stock changes, the counterparty pays or receives the commodity value, tariffs are applied, and the national ledger records trade balance.
- Transport and logistics investment projects for roads, rail, ports, warehouses and digital customs. These increase simulated route capacity.
- Persistent country ledgers, price history, fiscal history, event logs, and settings stored in a versioned localStorage save.
- A new national economy panel with dashboard, fiscal policy, global market, foreign trade, transport, debt/central-bank and reports tabs.

The legacy turn income and legacy government expense are guarded while the central economy bridge is active, preventing duplicate income and budget deductions. The old company-exchange Next-turn advance is also guarded. Industry production and daily industrial settlement remain the first stages of the daily pipeline; the company exchange and national tax/fiscal/market settlement run afterward.

Compatibility boundary: the existing company exchange, diplomacy UI, government panel and industry panel remain in place. The new system reads country/province/diplomatic data through a narrow bridge and writes treasury/tax/trade changes through explicit adapter methods. This is still a local-browser simulation; it is not yet server-authoritative or synchronized across online lobby participants. Economy values are gameplay estimates, not real-world national statistics. Browser end-to-end testing is still required.


## 21. Alliance governance and regional integration

The global market's former lightweight alliance list has been upgraded into a single consolidated alliance system. The duplicate alliance editor in the national command panel has been removed so that membership and governance are managed in one place.

- Eleven predefined regional and international organizations are migrated without deleting existing membership data.
- Membership is application-based: the player pays an application fee, the application remains pending, and the simulated member states decide it on a later simulation day. Applications can be cancelled; members can leave.
- Each organization has a shared treasury, recurring member dues, a rotating chair selected every five simulation days, a policy/rules registry, an application history and a project ledger.
- Members can contribute to the shared treasury and fund common-market, infrastructure, research and mutual-assistance projects. Funded projects progress through the simulation scheduler and apply bounded economic/activity effects when complete.
- Members can submit custom or template legislation. Each member receives one vote; the player's vote is explicit, simulated members vote at the deadline, and approved legislation is added to the alliance policy registry.
- Countries sharing an alliance receive preferential tariffs on bilateral trade. Alliances with explicit common-market or tariff-facilitation rules receive a larger discount; the discount is applied by the national economy trade settlement.
- The system records decisions and exposes a narrow bridge for economy integration and diagnostics.

The alliance system remains part of the local-browser game save and uses simulated decisions for non-player countries. It is not yet synchronized across online lobby participants or authoritative on a server. Real-world organization names are used as gameplay templates; membership and simulated votes are not live geopolitical data.


## 22. United Nations and multilateral diplomacy

The national/global command center now includes a dedicated United Nations panel, persisted inside the existing market game save so existing campaigns migrate without resetting.

- The General Assembly includes the countries in the game world, with one vote per country. Resolutions are decided by a majority of all members; a player who does not cast a vote abstains rather than receiving an automatic AI vote.
- The Security Council has five permanent members and ten rotating non-permanent seats. Council resolutions require at least nine affirmative votes; a permanent member's explicit veto blocks adoption. The player can vote yes/no and, when playing a permanent member, veto.
- Players can submit resolutions to either chamber, with a game-currency filing cost and a two-simulation-day voting window. AI countries cast simulated votes at the deadline.
- Resolution topics cover humanitarian assistance, public health, education/research, climate/environment, trade facilitation and mediation. Adopted resolutions create time-based development and assistance programs that affect bounded in-game country indicators.
- The humanitarian fund can be allocated to a selected member country. Mediation requests can be registered between two different countries and progress as a non-military diplomatic program.
- Session history, resolution records, mission progress and the fund persist in the existing game save. A narrow NATIONCRAFT_UN_CONTEXT bridge exposes membership, council composition and diagnostics.

This is an offline/local-browser simulation. UN membership, rotating seats, AI votes and decisions are game abstractions, not live UN data. Online shared voting and server-authoritative resolution state are not implemented by this change. The feature intentionally models diplomatic, economic and humanitarian outcomes rather than operational military activity.


## 23. Authoritative shared multiplayer world

The online lobby now has a separate server-authoritative world state in Supabase (`nc_worlds`) and an append-only revision event log (`nc_world_events`). The migration is `supabase/shared_world.sql` and must be run after `supabase/multiplayer.sql`.

- A started lobby is initialized once by its host. The seed contains only the countries selected by actual lobby members, with server-owned treasury, inventories, budget allocations and market prices.
- Every mutation is a `nc_world_command` RPC. It locks the world row, checks the expected revision, verifies the authenticated player belongs to the lobby and resolves the player's country from the membership table. Stale clients receive a revision conflict and must reload before retrying.
- Implemented shared commands: treasury transfers, server-priced goods trades with inventory and treasury settlement, national budget updates, alliance creation/join/leave/contributions, UN resolution proposals and votes, humanitarian-fund allocation, mediation requests, and host-controlled pause/speed/tick.
- Supabase Realtime publishes world revisions to all lobby members. A client module (`multiplayer-world.js`) displays the shared economy/diplomacy panel and listens for updates. Lobby session metadata is exposed by `NC_LOBBY_API`; the shared world bridge is `NC_SHARED_WORLD`.
- Only the lobby host can control and advance the shared clock. It starts paused; while running, the host batches simulation minutes to reduce database writes. Mission progress and resolution deadlines are processed in the server RPC.
- RLS permits lobby members to read their world and event log; direct client writes are revoked. Mutations are constrained to the RPC action whitelist. No service-role key is shipped to the browser.

Scope and limitations: this is the first authoritative online economy/diplomacy layer, not yet a full migration of every legacy offline subsystem. The shared world currently models participating lobby countries, not every AI country on the world map. Existing offline market, industry and alliance saves remain local and are not automatically imported. Run the new SQL migration in Supabase before testing online; browser-to-Supabase integration has not been executed in this change.
