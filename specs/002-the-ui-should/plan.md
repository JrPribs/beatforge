
# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]
**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from context (web=frontend+backend, mobile=app+api)
   → Set Structure Decision based on project type
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
5. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (e.g., `CLAUDE.md` for Claude Code, `.github/copilot-instructions.md` for GitHub Copilot, `GEMINI.md` for Gemini CLI, `QWEN.md` for Qwen Code or `AGENTS.md` for opencode).
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary
[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context
**Language/Version**: Angular 20, TypeScript 5.x
**Primary Dependencies**: Angular Material (M3), Tailwind CSS, Firebase Web SDK (Auth, Firestore, Storage), NgOptimizedImage, Tone.js ([docs](https://tonejs.github.io/)), tonal ([docs](https://github.com/tonaljs/tonal))
**Storage**: Firebase Firestore (preferred), Firebase Storage (samples), no custom backend
**Testing**: Angular testing utilities, Angular ESLint, Firebase Emulator Suite, Lighthouse (accessibility/performance)
**Target Platform**: Web (modern Chrome, Edge, Safari, Firefox); recent iPadOS/Android tablets for touch
**Project Type**: web
**Performance Goals**: Perceived pad input-to-sound latency ≤ 20 ms (desktop), ≤ 35 ms (tablet)
**Constraints**: Zoneless change detection; Signals for state; Direct Firebase SDK usage; Angular Material + Tailwind; Accessible (WCAG AA); Unauth play allowed; Auth required for recording/advanced
**Scale/Scope**: MVP UI scope for pads/transport/sections; future features will expand sequencer/mixer/AI

**Audio & Music Libraries Usage Policy**:
- Use Tone.js Transport and scheduling primitives for all timing/sync and playback; avoid custom schedulers. See Tone Transport and scheduling guidance ([Tone.js](https://tonejs.github.io/)).
- Use Tone.js instruments/effects and `Tone.Player`/`Tone.Sampler` for sample playback where possible.
- Use tonal for music theory: scales/keys/notes, transposition, chord/interval utilities ([tonal](https://github.com/tonaljs/tonal)).
- Waveform visualization: defer selection; shortlist candidates and pick one during the sampler editor phase.

**Built-in Drum Kits (assets)**:
- Root: `/Users/john/ai-apps/beatforge/public/assets/kits/`
- Categories: `acoustic/`, `electronic/`, `hiphop/`, `kurzweil/`, `vinyl/`
- Example starter kits:
  - Acoustic Factory: `/public/assets/kits/acoustic/00-acoustic-factory/{kick.wav,snare.wav,hihat-closed.wav,hihat-open.wav}`
  - Electronic Factory: `/public/assets/kits/electronic/00-electronic-factory/{kick.wav,snare.wav,hihat-closed.wav,hihat-open.wav}`
  - Hip-Hop Classic: `/public/assets/kits/hiphop/00-hip-hop-classic/*.wav`
  - Acoustic Standard Set: `/public/assets/kits/acoustic/03-acoustic-standard/*.wav`
  - Vinyl Classic: `/public/assets/kits/vinyl/01-vinyl-classic/*.wav`
- Index: `/public/assets/kits/index.json` (present; structure to be read for listing)
- File naming: Uses abbreviations (e.g., `ClHat`, `OpHat`, `Kick`, `Snr`, `SdSt`, `Tom`, `Ride`, `Crash`).
- Mapping approach:
  - Provide default 4x4 pad map per kit (Kick, Snare, Closed Hat, Open Hat, Clap/Perc, Toms, Crash/Ride as available)
  - Allow per-pad reassignment from within the same kit folder or across kits
  - Optional humanized display names derived from filename heuristics (e.g., `CYCdh_K3ClHat-01.wav` → "Closed Hi-Hat 01")
  - Future: Persist user-created kit maps to Firestore under user profile when Authenticated

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

[Gates determined based on constitution file]

## Project Structure

### Documentation (this feature)
```
specs/[###-feature]/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
# Option 1: Single project (DEFAULT)
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# Option 2: Web application (when "frontend" + "backend" detected)
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# Option 3: Mobile + API (when "iOS/Android" detected)
api/
└── [same as backend above]

ios/ or android/
└── [platform-specific structure]
```

**Structure Decision**: [DEFAULT to Option 1 unless Technical Context indicates web/mobile app]

## Phase 0: Outline & Research
- Decision: Use Tone.js for all audio scheduling and the global transport; avoid custom scheduling logic
  - Rationale: Battle-tested, sample-accurate scheduling and transport controls; DAW-like features out-of-the-box ([Tone.js](https://tonejs.github.io/))
  - Alternatives: Raw Web Audio timing (rejected: more boilerplate, brittle)
- Decision: Use Tone.js for sample playback (`Tone.Player`, `Tone.Sampler`) and effects routing
  - Rationale: Flexible routing, effects, and polyphony with minimal code
- Decision: Use tonal for scale/key/interval/chord utilities and transposition
  - Rationale: Mature theory toolkit; reduces risk and custom code ([tonal](https://github.com/tonaljs/tonal))
- Decision: Waveform visualization library to be selected during sampler editor design
  - Rationale: Keep options open; evaluate integration and performance tradeoffs then
- Decision: Angular 20 with zoneless change detection and signals
  - Rationale: Minimal overhead, improved perf; aligns with constitution
- Decision: Angular Material + Tailwind
  - Rationale: Accessibility + rapid layout; shared tokens
- Decision: Firebase SDK direct (Auth, Firestore, Storage)
  - Rationale: Simplicity; avoids over-abstraction
- Decision: Unauth usage allowed (pads/piano); Auth gates recording/advanced
  - Rationale: Lower friction; aligns with product goals
- Decision: Accessibility targets (WCAG AA), 48×48 px targets, reduced motion option
  - Rationale: Inclusive design
- Decision: Performance targets (≤ 20 ms desktop; ≤ 35 ms tablet), animation 120 ms
  - Rationale: Tactile feel

All prior NEEDS CLARIFICATION resolved with proposed defaults above.

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

1. **Extract entities from feature spec** → `data-model.md`:
   - Entity name, fields, relationships
   - Validation rules from requirements
   - State transitions if applicable

2. **Generate API contracts** from functional requirements:
   - For each user action → endpoint
   - Use standard REST/GraphQL patterns
   - Output OpenAPI/GraphQL schema to `/contracts/`

3. **Generate contract tests** from contracts:
   - One test file per endpoint
   - Assert request/response schemas
   - Tests must fail (no implementation yet)

4. **Extract test scenarios** from user stories:
   - Each story → integration test scenario
   - Quickstart test = story validation steps

5. **Update agent file incrementally** (O(1) operation):
   - Run `.specify/scripts/bash/update-agent-context.sh cursor` for your AI assistant
   - If exists: Add only NEW tech from current plan
   - Preserve manual additions between markers
   - Update recent changes (keep last 3)
   - Keep under 150 lines for token efficiency
   - Output to repository root

**Output**: data-model.md, /contracts/*, failing tests, quickstart.md, agent-specific file

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- Load `.specify/templates/tasks-template.md` as base
- Generate tasks from Phase 1 design docs (contracts, data model, quickstart)
- Each contract → contract test task [P]
- Each entity → model creation task [P] 
- Each user story → integration test task
- Implementation tasks to make tests pass

**Ordering Strategy**:
- TDD order: Tests before implementation 
- Dependency order: Models before services before UI
- Mark [P] for parallel execution (independent files)

**Estimated Output**: 25-30 numbered, ordered tasks in tasks.md

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking
*Fill ONLY if Constitution Check has violations that must be justified*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |


## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [ ] Phase 0: Research complete (/plan command)
- [ ] Phase 1: Design complete (/plan command)
- [ ] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [ ] Initial Constitution Check: PASS
- [ ] Post-Design Constitution Check: PASS
- [ ] All NEEDS CLARIFICATION resolved
- [ ] Complexity deviations documented

---
*Based on Constitution v2.1.1 - See `/memory/constitution.md`*

## AI Features & Integration Plan
- Orchestration: Google Genkit flows running in Firebase Cloud Functions for all AI jobs (step tracing, retries, queueing)
- Provider: Replicate (managed inference); evaluate direct MiniMax API as alternative path where beneficial
- Models:
  - Text-to-music: Meta MusicGen (melody/large) ([replicate.com/meta/musicgen](https://replicate.com/meta/musicgen))
  - Lyrics+vocals generation: MiniMax music-01 (also usable for music-only) ([replicate.com/minimax/music-01](https://replicate.com/minimax/music-01))
  - Text-to-sample/remix: MusicGen Remixer ([replicate.com/sakemin/musicgen-remixer](https://replicate.com/sakemin/musicgen-remixer))
  - Fast text-to-music with duration control: ACE-Step (good for fixed-length samples/loops) ([replicate.com/lucataco/ace-step](https://replicate.com/lucataco/ace-step))
- Model selection guidelines:
  - Need exact duration loop/sample → prefer ACE-Step
  - Need remix/conditioning on input clip → MusicGen Remixer
  - Need lyrics + vocals generation → MiniMax music-01
  - General text-to-music quality with melody conditioning → MusicGen (melody/large)
- Architecture:
  - Frontend creates AI job documents in Firestore with parameters (prompt, model, settings) and uploads any input audio to Storage
  - Genkit flow (Cloud Function) executes provider call (Replicate or MiniMax), polls status, and writes status/progress/output URLs back to Firestore
  - Client subscribes to job doc; offers cancel/retry
  - Outputs stored in Firebase Storage with metadata (prompt, model, seed, duration)
- Guardrails:
  - Auth gate AI jobs (anonymous read-only demo allowed without AI writes)
  - Quotas/limits per user tier; timeouts and retries
  - Clear disclosure of cost/latency; background processing UX
- UX Flows:
  - Text-to-music: prompt + optional style ref → job → preview → accept to project
  - Text-to-sample/remix: upload clip + prompt/style → job → result replaces/adds pad sample
  - Text-to-audio (vocals/samples): lyrics + style → job → add to sampler track
