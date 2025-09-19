# Research Decisions: MPC-Inspired UI

## Angular + Change Detection
- Decision: Angular 20 with zoneless change detection and signals
- Rationale: Lower overhead, predictable updates; aligns with constitution
- Alternatives: Zone.js default (rejected: overhead, less explicit)

## UI Library + Styling
- Decision: Angular Material (M3) for components; Tailwind for layout/spacing; theme tokens unified
- Rationale: Accessibility + speed
- Alternatives: Headless + custom components (rejected: higher effort, risk)

## Firebase Usage
- Decision: Direct Firebase Web SDK for Auth, Firestore, Storage; no abstraction layers
- Rationale: Simplicity, maintainability, fewer layers
- Alternatives: Repository pattern (defer until complexity arises)

## Access Model
- Decision: Unauthenticated users can play pads/piano; Auth required for recording and advanced features
- Rationale: Reduce friction; encourage exploration

## Accessibility
- Decision: WCAG AA targets; high-contrast theme; reduced motion option
- Rationale: Inclusive design
- Alternatives: AA Large only (rejected: insufficient for general content)

## Performance Targets
- Decision: Perceived input-to-sound latency ≤ 20 ms (desktop), ≤ 35 ms (tablet)
- Rationale: Tactile feel similar to hardware
- Alternatives: 50 ms+ (rejected: noticeable lag)

## Interaction Design Defaults
- Decision: Pad animation duration 120 ms (100–150 ms acceptable)
- Decision: Touch target minimum 48×48 px
- Decision: Supported browsers: latest 2 versions of Chrome, Edge, Safari, Firefox; devices: iPadOS 16+, Android 12+

## Visual References
- Decision: Use `prompt-images/` as design references (MPC One/Live, MPD218, MPK Mini, Maschine screen)
- Rationale: Maintain coherent MPC-inspired vocabulary without copying branding

## Open Questions (tracked, but set defaults for plan)
- Specific MPC model priority (default: MPC One/Live cues)
- Legal/IP review for degree of visual similarity (branding avoided)

## AI Providers & Models (Music)
- Option: Replicate – Meta MusicGen (text-to-music), MiniMax music-01 (lyrics+vocals), MusicGen Remixer (text-to-sample/remix)
  - MusicGen: text or melody-conditioned music generation; predictable costs and ~66s runtime on A100 ([replicate.com/meta/musicgen](https://replicate.com/meta/musicgen))
  - MiniMax music-01: lyrics-to-music with vocals up to 60s; style from reference ([replicate.com/minimax/music-01](https://replicate.com/minimax/music-01))
  - MusicGen Remixer: remix with chord conditioning and beat-sync features; ~5 min runtime, higher cost ([replicate.com/sakemin/musicgen-remixer](https://replicate.com/sakemin/musicgen-remixer))
- Alternatives: Self-host Audiocraft or local inference later; initial MVP favors managed Replicate for speed and reliability.

### Decisions
- Use Replicate API for:
  - Text-to-music: Meta MusicGen (primary) and/or MiniMax music-01 for lyrics+vocals.
  - Text-to-sample/remix: MusicGen Remixer for transforming uploaded clips.
- Rationale: Managed GPU, predictable pricing, fast start; flexible model choice.
- Limitations: Latency (60–300s), cost per run; async job handling required.

### Integration Notes
- Trigger long-running predictions from Firebase Cloud Functions to avoid browser timeouts; store request/response in Firestore; stream progress to client.
- Enforce usage limits/quotas by auth tier; provide cancel/timeout.
- Persist outputs to Firebase Storage; attach metadata (prompt, model/version, seed) for reproducibility.

### Additional Models
- ACE-Step: fast, open text-to-music with duration control; low run cost and ~15s typical prediction on L40S. Suitable for generating exact-length loops/samples ([replicate.com/lucataco/ace-step](https://replicate.com/lucataco/ace-step)).
- MiniMax music-01: can be used for both music generation and vocals (lyrics-to-music) up to 60s; useful for quick vocal hooks or short pieces ([replicate.com/minimax/music-01](https://replicate.com/minimax/music-01)).

### Orchestration
- Google Genkit: Use flows to orchestrate long-running AI jobs (queueing, retries, step logging) and call external providers (e.g., Replicate) from Firebase Cloud Functions. Benefits: consistent tracing, typed steps, easy composition with Firestore/Storage.
