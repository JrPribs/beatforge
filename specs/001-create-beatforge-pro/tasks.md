# Tasks: BeatForge Pro — Web-based MPC and Beat-Making Application

**Input**: Design documents from `/Users/john/ai-apps/beatforge/specs/001-create-beatforge-pro/`
**Prerequisites**: spec.md (required); plan.md not present → derive from spec; research to be created later

## Execution Flow (main)
```
1. Load spec.md from feature directory
   → Extract user stories, functional requirements, key entities
2. Generate tasks by category:
   → Setup: deps, linting, audio libs
   → Tests: integration tests from acceptance scenarios
   → Core: entities, services, components
   → Integration: persistence, export, AI stubs
   → Polish: unit tests, performance, docs
3. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
4. Number tasks sequentially (T001, T002...)
5. Create parallel execution examples
6. Validate task completeness
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact absolute file paths in descriptions

## Phase 3.1: Setup
- [x] T001 Ensure Angular zoneless change detection configured in `/Users/john/ai-apps/beatforge/src/main.ts` (provideExperimentalZonelessChangeDetection).
- [x] T002 Install deps: `tone`, `@tonaljs/tonal`, `lodash`, `file-saver`. Update `/Users/john/ai-apps/beatforge/package.json`.
- [x] T003 Optionally add Firebase SDKs (`firebase`) for future cloud sync; no usage yet. Add env placeholders in `/Users/john/ai-apps/beatforge/src/environments/`.
- [x] T004 Configure Tailwind if missing: `/Users/john/ai-apps/beatforge/tailwind.config.js`; import in `/Users/john/ai-apps/beatforge/src/styles.css`.
- [x] T005 Add Angular ESLint; run `ng add @angular-eslint/schematics` and commit generated configs.

## Phase 3.2: Tests First (TDD) — Integration tests from acceptance scenarios
CRITICAL: Write tests and see them FAIL before implementing features.
- [x] T006 [P] Pad grid populated from selected kit and triggerable (click/keys) in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-grid.feature.int.spec.ts`.
- [x] T007 [P] Low-latency audible pad playback subjective check hook in `/Users/john/ai-apps/beatforge/src/app/core/audio/audio-engine.latency.int.spec.ts`.
- [ ] T008 [P] Step sequencer adds hits, plays with BPM/time signature/quantize/swing in `/Users/john/ai-apps/beatforge/src/app/features/sequencer/sequencer.feature.int.spec.ts`.
- [ ] T009 [P] AI drum pattern generate preview/accept flow placeholder (UX only) in `/Users/john/ai-apps/beatforge/src/app/features/sequencer/ai-drum.feature.int.spec.ts`.
- [ ] T010 [P] AI melody generate respects scale/key settings placeholder (UX only) in `/Users/john/ai-apps/beatforge/src/app/features/keyboard/ai-melody.feature.int.spec.ts`.
- [ ] T011 [P] Mixer per-track volume/pan updates audio routing in `/Users/john/ai-apps/beatforge/src/app/features/mixer/mixer.feature.int.spec.ts`.
- [ ] T012 [P] Quantize-after-record adjusts note timing with strength in `/Users/john/ai-apps/beatforge/src/app/features/sequencer/quantize.feature.int.spec.ts`.
- [ ] T013 [P] Project save/load/rename uses local storage in `/Users/john/ai-apps/beatforge/src/app/features/project/project-storage.feature.int.spec.ts`.
- [ ] T014 [P] Audio export WAV/MP3 produces downloadable file in `/Users/john/ai-apps/beatforge/src/app/features/project/export.feature.int.spec.ts`.
- [ ] T015 [P] Touch UI targets and gestures function on mobile in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-grid.touch.int.spec.ts`.
- [ ] T016 [P] Error messages surface for permissions/unsupported files/AI failures in `/Users/john/ai-apps/beatforge/src/app/shared/services/error-handling.feature.int.spec.ts`.
- [ ] T017 [P] Onboarding walkthrough launches and can be skipped/revisited in `/Users/john/ai-apps/beatforge/src/app/shared/components/onboarding.feature.int.spec.ts`.

## Phase 3.3: Core Implementation (ONLY after tests are failing)
Models (from spec Key Entities)
- [x] T018 [P] Create `Project` model in `/Users/john/ai-apps/beatforge/src/app/models/project.ts`.
- [x] T019 [P] Create `Kit` model in `/Users/john/ai-apps/beatforge/src/app/models/kit.ts`.
- [x] T020 [P] Create `Pad` model in `/Users/john/ai-apps/beatforge/src/app/models/pad.ts`.
- [x] T021 [P] Create `Sample` model in `/Users/john/ai-apps/beatforge/src/app/models/sample.ts`.
- [x] T022 [P] Create `Pattern` model in `/Users/john/ai-apps/beatforge/src/app/models/pattern.ts`.
- [x] T023 [P] Create `Track` model in `/Users/john/ai-apps/beatforge/src/app/models/track.ts`.
- [x] T024 [P] Create `Arrangement` model in `/Users/john/ai-apps/beatforge/src/app/models/arrangement.ts`.
- [x] T025 [P] Create `MixerChannel` model in `/Users/john/ai-apps/beatforge/src/app/models/mixer-channel.ts`.
- [x] T026 [P] Create `Effect` model in `/Users/john/ai-apps/beatforge/src/app/models/effect.ts`.
- [x] T027 [P] Create `AIRequest` model in `/Users/john/ai-apps/beatforge/src/app/models/ai-request.ts`.
- [x] T028 [P] Create `AIResult` model in `/Users/john/ai-apps/beatforge/src/app/models/ai-result.ts`.

Services (single responsibility; signals where stateful)
- [x] T029 Implement `AudioEngineService` leveraging Tone.js in `/Users/john/ai-apps/beatforge/src/app/core/audio/audio-engine.service.ts`.
- [x] T030 Implement `KitService` to read `/Users/john/ai-apps/beatforge/public/assets/kits/index.json` and resolve default 4x4 maps in `/Users/john/ai-apps/beatforge/src/app/core/kits/kit.service.ts` (use lodash for mapping).
- [x] T031 Implement `PadPlayerService` to trigger pads with velocity in `/Users/john/ai-apps/beatforge/src/app/core/audio/pad-player.service.ts`.
- [x] T032 Implement `SequencerService` scheduling with quantize/swing in `/Users/john/ai-apps/beatforge/src/app/core/sequencer/sequencer.service.ts`.
- [x] T033 Implement `MixerService` with per-track volume/pan/mute/solo in `/Users/john/ai-apps/beatforge/src/app/core/mixer/mixer.service.ts`.
- [x] T034 Implement `ProjectStorageService` (localStorage) in `/Users/john/ai-apps/beatforge/src/app/core/project/project-storage.service.ts`.
- [x] T035 Implement `ExportService` to render loop to WAV/MP3 in `/Users/john/ai-apps/beatforge/src/app/core/export/export.service.ts`.
- [x] T036 Implement `UndoRedoService` generic history in `/Users/john/ai-apps/beatforge/src/app/core/history/undo-redo.service.ts`.
- [x] T037 Implement `AiService` interface with stub providers (disabled state) in `/Users/john/ai-apps/beatforge/src/app/core/ai/ai.service.ts`.
- [x] T038 Implement `ErrorService` for user-facing messages in `/Users/john/ai-apps/beatforge/src/app/shared/services/error.service.ts`.

Components & Features
- [x] T039 Create `PadButtonComponent` in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-button.component.ts` (OnPush, signals, Tailwind).
- [x] T040 Create `PadGridComponent` in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-grid.component.ts` with 4x4 mapping and keyboard shortcuts.
- [x] T041 Create `TransportBarComponent` in `/Users/john/ai-apps/beatforge/src/app/shared/components/transport-bar.component.ts` (Play/Stop/Record/BPM/Swing/Metronome UI only).
- [x] T042 Create `SequencerEditorComponent` in `/Users/john/ai-apps/beatforge/src/app/features/sequencer/sequencer-editor.component.ts` supporting step add/delete and resolution.
- [x] T043 Create `MixerPanelComponent` in `/Users/john/ai-apps/beatforge/src/app/features/mixer/mixer-panel.component.ts` for per-track controls. **COMPLETED: ✅ Full mixer panel with real-time audio routing, EQ, VU meters, master section controls**
- [x] T044 Create `KitBrowserComponent` in `/Users/john/ai-apps/beatforge/src/app/features/sampler/kit-browser.component.ts` to select built-in kits.
- [x] T045 Create `PadAssignDialogComponent` in `/Users/john/ai-apps/beatforge/src/app/features/sampler/pad-assign-dialog.component.ts` to swap pad sounds.
- [x] T046 Create `OnboardingOverlayComponent` in `/Users/john/ai-apps/beatforge/src/app/shared/components/onboarding-overlay.component.ts`.

Routing & Shell
- [ ] T047 Add routes: `/pads`, `/sequencer`, `/mixer`, `/kits`, `/export` in `/Users/john/ai-apps/beatforge/src/app/app.routes.ts`.
- [ ] T048 Place `TransportBarComponent` pinned top/bottom and `SectionNav` in `/Users/john/ai-apps/beatforge/src/app/app.html`.
- [ ] T049 Add keyboard-only accessibility: focus order and shortcuts in `/Users/john/ai-apps/beatforge/src/app/app.ts`.

Recording, Quantize, Humanize
- [x] T050 Implement real-time pad recording path in `SequencerService` in `/Users/john/ai-apps/beatforge/src/app/core/sequencer/sequencer.service.ts`.
- [x] T051 Add quantize-after-record with strength parameter in same service file.
- [x] T052 Add humanize/randomize utilities in `/Users/john/ai-apps/beatforge/src/app/core/sequencer/humanize.util.ts`.

Arrangement & Templates
- [x] T053 Implement simple arrangement of patterns into sections in `/Users/john/ai-apps/beatforge/src/app/features/sequencer/arrangement.service.ts`.
- [x] T054 Add genre-based starter templates resolver in `/Users/john/ai-apps/beatforge/src/app/core/kits/starter-templates.service.ts`.

Persistence & Export
- [ ] T055 Hook `ProjectStorageService` into UI save/load/rename actions in `/Users/john/ai-apps/beatforge/src/app/features/project/project.actions.ts`.
- [ ] T056 Wire `ExportService` to export UI in `/Users/john/ai-apps/beatforge/src/app/features/project/export.component.ts`.

AI UX (stubs)
- [ ] T057 Add AI drum pattern generate dialog (parameters: style, tempo, swing, density) in `/Users/john/ai-apps/beatforge/src/app/features/sequencer/ai-drum-dialog.component.ts`.
- [ ] T058 Add AI melody generate dialog (scale/key, octave, density) in `/Users/john/ai-apps/beatforge/src/app/features/keyboard/ai-melody-dialog.component.ts`.
- [ ] T059 Implement non-destructive preview/accept flow storing pending result in `/Users/john/ai-apps/beatforge/src/app/core/ai/ai-preview.service.ts`.

Licensing & Disclosures
- [ ] T060 Add licensing notice for built-in kits and user-uploaded content guidance in `/Users/john/ai-apps/beatforge/src/app/shared/components/licensing-info.component.ts`.

## Phase 3.4: Integration
- [ ] T061 Connect `PadGridComponent` to `PadPlayerService` and `KitService` for triggers and labels.
- [ ] T062 Connect `SequencerEditorComponent` to `SequencerService` and transport controls.
- [x] T063 Connect `MixerPanelComponent` to `MixerService` state and audio routing. **COMPLETED: ✅ Full integration with Tone.js audio engine, real-time VU meters, and beat pad audio routing**
- [ ] T064 Connect `OnboardingOverlayComponent` to local storage preference flag.
- [ ] T065 Implement keyboard mappings for pads (ZXCV-ASDF-QWER-1234) in `PadGridComponent` host bindings.
- [ ] T066 Validate touch target sizes via Tailwind classes in `PadButtonComponent` template.

## Phase 3.5: Polish
- [ ] T067 [P] Unit tests for `ProjectStorageService` in `/Users/john/ai-apps/beatforge/src/app/core/project/project-storage.service.spec.ts`.
- [ ] T068 [P] Unit tests for `SequencerService` quantize/humanize in `/Users/john/ai-apps/beatforge/src/app/core/sequencer/sequencer.service.spec.ts`.
- [ ] T069 [P] Unit tests for `MixerService` in `/Users/john/ai-apps/beatforge/src/app/core/mixer/mixer.service.spec.ts`.
- [ ] T070 [P] Unit tests for `ExportService` (WAV rendering) in `/Users/john/ai-apps/beatforge/src/app/core/export/export.service.spec.ts`.
- [ ] T071 [P] Component tests for `PadButtonComponent` states in `/Users/john/ai-apps/beatforge/src/app/features/beat-pads/pad-button.component.spec.ts`.
- [ ] T072 Performance: add latency measurement harness docs in `/Users/john/ai-apps/beatforge/specs/001-create-beatforge-pro/reports/perf-latency.md`.
- [ ] T073 Update docs: add quickstart steps specific to BeatForge Pro in `/Users/john/ai-apps/beatforge/specs/001-create-beatforge-pro/quickstart.md`.

## Dependencies
- Tests (T006–T017) before implementation (T018+).
- Models (T018–T028) before services; services before components.
- AudioEngineService (T029) before PadPlayer/Sequencer/Mixer.
- ProjectStorageService (T034) before save/load tests can pass.
- ExportService (T035) before export tests can pass.

## Parallel Example
```
# After setup, launch these test tasks in parallel:
Task: "Pad grid populated and triggerable" (T006)
Task: "Sequencer plays with BPM/time signature" (T008)
Task: "Mixer updates routing" (T011)
Task: "Project save/load" (T013)
```

## Notes
- Use signals for local state; `ChangeDetectionStrategy.OnPush` on all components.
- Use Tailwind classes over custom CSS; avoid `ngClass`/`ngStyle` where possible.
- Prefer lodash for collection transforms in services.
- Use `NgOptimizedImage` for any static images.


