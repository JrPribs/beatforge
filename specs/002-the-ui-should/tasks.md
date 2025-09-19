# Tasks: MPC-Inspired UI for BeatForge Pro

**Input**: Design documents from `/Users/john/ai-apps/beatforge/specs/002-the-ui-should/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/, quickstart.md

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: No external APIs (per README) → skip contract tests
   → research.md: Extract decisions → setup tasks
   → quickstart.md: Extract validation flows → integration tests
3. Generate tasks by category:
   → Setup: deps, linting, Tailwind, Material, zoneless
   → Tests: integration tests from acceptance scenarios
   → Core: UI models, components, services
   → Integration: routing, theming, accessibility toggles
   → Polish: unit tests, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Create parallel execution examples
7. Validate task completeness
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact absolute file paths in descriptions

## Phase 3.1: Setup
- [ ] T001 Ensure Angular zoneless change detection configured in `/Users/john/ai-apps/beatforge/src/main.ts` (provideExperimentalZonelessChangeDetection).
- [ ] T002 Install UI deps: Angular Material, Tailwind, Firebase, Tone.js, tonal, lodash. Update `/Users/john/ai-apps/beatforge/package.json`.
- [ ] T003 Configure Tailwind: create `/Users/john/ai-apps/beatforge/tailwind.config.js` and import in `/Users/john/ai-apps/beatforge/src/styles.css`.
- [ ] T004 Initialize Angular Material theme tokens and typography in `/Users/john/ai-apps/beatforge/src/styles.css`.
- [ ] T005 Add Angular ESLint config; run `ng add @angular-eslint/schematics` and commit generated files.

## Phase 3.2: Tests First (TDD) — Integration tests from spec acceptance scenarios
CRITICAL: Write tests and see them FAIL before implementing UI.
- [ ] T006 [P] Pads grid visible with labeled 4x4 matrix in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-grid.component.int.spec.ts`.
- [ ] T007 [P] Pad visual feedback on press (idle→pressed→recording states) in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-button.component.int.spec.ts`.
- [ ] T008 [P] Transport grouping (Play/Stop/Record/BPM/Swing/Metronome) visible and labeled in `/Users/john/ai-apps/beatforge/src/app/shared/components/transport-bar.component.int.spec.ts`.
- [ ] T009 [P] Section navigation tabs (Pads, Sequencer, Mixer) switch views in `/Users/john/ai-apps/beatforge/src/app/shared/components/section-nav.component.int.spec.ts`.
- [ ] T010 [P] Dark mode maintains WCAG AA contrast for pad labels in `/Users/john/ai-apps/beatforge/src/app/shared/services/theme.service.int.spec.ts`.
- [ ] T011 [P] Touch targets ≥ 48×48 px and min 8px spacing verified via DOM measurement in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-grid.accessibility.int.spec.ts`.
- [ ] T012 [P] Design references page renders images from `/Users/john/ai-apps/beatforge/prompt-images/` in `/Users/john/ai-apps/beatforge/src/app/features/project/design-references.component.int.spec.ts`.

## Phase 3.3: Core Implementation (ONLY after tests are failing)
Models (from data-model.md)
- [ ] T013 [P] Define `UITheme` model in `/Users/john/ai-apps/beatforge/src/app/models/ui-theme.ts`.
- [ ] T014 [P] Define `PadComponent` model in `/Users/john/ai-apps/beatforge/src/app/models/pad-component.ts`.
- [ ] T015 [P] Define `TransportBar` model in `/Users/john/ai-apps/beatforge/src/app/models/transport-bar.ts`.
- [ ] T016 [P] Define `SectionNavigation` model in `/Users/john/ai-apps/beatforge/src/app/models/section-navigation.ts`.
- [ ] T017 [P] Define `DesignReference` model in `/Users/john/ai-apps/beatforge/src/app/models/design-reference.ts`.

Components
- [ ] T018 Create `PadButtonComponent` at `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-button.component.ts` with OnPush, signals, Tailwind classes.
- [ ] T019 Create `PadGridComponent` at `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-grid.component.ts` rendering a labeled 4x4 grid, keyboard bindings, touch sizing.
- [ ] T020 Create `TransportBarComponent` at `/Users/john/ai-apps/beatforge/src/app/shared/components/transport-bar.component.ts` with grouped controls (no audio wiring yet).
- [ ] T021 Create `SectionNavComponent` at `/Users/john/ai-apps/beatforge/src/app/shared/components/section-nav.component.ts` with tabs/buttons for Pads/Sequencer/Mixer.
- [ ] T022 Create `DesignReferencesComponent` at `/Users/john/ai-apps/beatforge/src/app/features/project/design-references.component.ts` using `NgOptimizedImage` to display images.

Services & State
- [ ] T023 [P] Implement `ThemeService` (signals for dark/high-contrast/reduced-motion) in `/Users/john/ai-apps/beatforge/src/app/shared/services/theme.service.ts`.
- [ ] T024 [P] Implement `UiPreferencesService` to persist UI toggles (local storage) in `/Users/john/ai-apps/beatforge/src/app/shared/services/ui-preferences.service.ts`.

Routing & Shell
- [ ] T025 Update `/Users/john/ai-apps/beatforge/src/app/app.routes.ts` to add lazy routes for Pads `/pads`, Sequencer `/sequencer`, Mixer `/mixer`, and `/design`.
- [ ] T026 Wire `SectionNavComponent` into `/Users/john/ai-apps/beatforge/src/app/app.html` and route outlets.
- [ ] T027 Add top/bottom pinned `TransportBarComponent` in `/Users/john/ai-apps/beatforge/src/app/app.html` with responsive layout (Tailwind).

Accessibility & Visual
- [ ] T028 [P] Add high-contrast theme tokens and class toggles in `/Users/john/ai-apps/beatforge/src/styles.css`.
- [ ] T029 [P] Implement reduced motion option (disable pad animations) using CSS prefers-reduced-motion and ThemeService flag in `/Users/john/ai-apps/beatforge/src/styles.css` and component bindings.
- [ ] T030 [P] Ensure pad labels use text plus icons; avoid color-only states in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-button.component.ts`.

Onboarding (Optional per spec)
- [ ] T031 Create `OnboardingOverlayComponent` at `/Users/john/ai-apps/beatforge/src/app/shared/components/onboarding-overlay.component.ts` explaining pad grid, transport, sections.
- [ ] T032 Add `showOnboarding` toggle to `UiPreferencesService`; show on first run in `/Users/john/ai-apps/beatforge/src/app/app.ts`.

## Phase 3.4: Integration
- [ ] T033 Integrate `ThemeService` toggles with UI controls in `TransportBarComponent` (dark, contrast, reduced motion).
- [ ] T034 Add keyboard mappings for pads (e.g., ZXCV-ASDF-QWER-1234) in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-grid.component.ts` via host bindings.
- [ ] T035 Ensure 48×48 px targets and 8px spacing using Tailwind classes in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-button.component.ts` template.
- [ ] T036 Render design reference list with file names and captions in `/Users/john/ai-apps/beatforge/src/app/features/project/design-references.component.ts`.

## Phase 3.5: Polish
- [ ] T037 [P] Unit tests for `ThemeService` in `/Users/john/ai-apps/beatforge/src/app/shared/services/theme.service.spec.ts`.
- [ ] T038 [P] Unit tests for `UiPreferencesService` in `/Users/john/ai-apps/beatforge/src/app/shared/services/ui-preferences.service.spec.ts`.
- [ ] T039 [P] Component tests for `PadButtonComponent` visual states in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-button.component.spec.ts`.
- [ ] T040 Lighthouse/Accessibility check: document results in `/Users/john/ai-apps/beatforge/specs/002-the-ui-should/reports/lighthouse.md`.
- [ ] T041 Update docs: add UI screenshots and notes in `/Users/john/ai-apps/beatforge/specs/002-the-ui-should/research.md` (append Design Notes section).

## Dependencies
- Tests (T006–T012) before implementation (T013+).
- Models (T013–T017) before components/services that consume them.
- Routing shell (T025–T027) before section switching tests can pass.
- ThemeService (T023) before dark/contrast tests (T010) can pass.

## Parallel Example
```
# Launch these in parallel after setup:
Task: "Pads grid visible test" (T006)
Task: "Pad visual feedback test" (T007)
Task: "Transport grouping test" (T008)
Task: "Section navigation test" (T009)
```

## Notes
- Standalone components only; do NOT set `standalone: true` explicitly (Angular 20 default).
- Use signals for state; `ChangeDetectionStrategy.OnPush` on all components.
- Use Tailwind classes over custom CSS; avoid `ngClass`/`ngStyle`; prefer `[class]` and `[style]` bindings.
- Use `NgOptimizedImage` for static images in `prompt-images/`.


