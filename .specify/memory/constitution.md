# Beatforge Web App Constitution

## Core Principles

### I. Firebase-First Serverless Delivery
- Prefer Firebase Hosting, Auth, Firestore, Storage, Remote Config, and Cloud Messaging before introducing custom infrastructure.
- Access data through Firebase Web SDKs with strongly typed converters and pure data mappers; avoid raw REST calls unless the SDK lacks coverage.
- Create Cloud Functions only when privileged server-side execution is mandatory (e.g., multi-user aggregations, third-party webhooks, scheduled jobs) and document the rationale, owner, and deprecation plan for each function.

### II. Angular Signal Architecture
- Build with standalone Angular features and components by default and omit explicit `standalone: true` declarations.
- Manage local state with `signal()`, derive values with `computed()`, and isolate side effects with `effect()` or RxJS interop; prefer immutable patterns.
- Enforce `ChangeDetectionStrategy.OnPush`, bind inputs/outputs via `input()` and `output()`, and define host bindings/handlers inside the `host` config for predictability and testability.

### III. Custom Themed Material + Tailwind UI
- Use Angular Material as the UI library, delivering a project-specific Material 3 theme defined in `src/theme/material-theme.scss` and registered at app bootstrap.
- Expose Material palette, typography, and elevation tokens as CSS variables, importing them into `tailwind.config.ts` so utility classes reflect the same design system.
- Apply Tailwind for layout, spacing, and responsive composition while relying on Material components for accessibility-critical interactions.
- Serve static imagery through `NgOptimizedImage` with responsive breakpoints and lazy loading defaults.

### IV. Security, Privacy & Data Integrity
- Treat Firebase Security Rules as the enforcement layer; every rule or schema change ships with emulator tests validating least-privilege access.
- Guard data with typed Firestore models and runtime validation (e.g., zod) before persisting or rendering user-generated content.
- Keep secrets in Firebase environment configs or CI/CD secret stores; never embed credentials or service keys in source control.

### V. Performance, Reliability & Observability
- Lazy load feature routes and defer heavy Material modules using `provideRouter` with route-level code splitting and prefetch strategies.
- Enable Angular server-side rendering on Firebase Hosting when SEO or initial paint metrics demand it, and configure CDN caching with safe cache keys.
- Instrument with Firebase Performance Monitoring, Crashlytics (via SDK interop), and structured logging to trace regressions; define actionable alert thresholds.
- Enforce automated Angular ESLint, unit, integration (emulator), Tailwind build, and Lighthouse accessibility/performance checks in CI as merge blockers.

## Platform Standards

- **Code Organization**: Group features with co-located UI, state, and Firebase access layers; expose only feature-level index exports and avoid deep barrel chains.
- **Data Access**: Wrap Firestore collection access in repository services with typed converters and guard rails for pagination and caching. Prefer snapshot listeners surfaced as signals; use `firstValueFrom` only for one-off reads.
- **Async Patterns**: Convert observables to signals via `toSignal` or bridge with `signal()` + `effect()`; manage loading/error states with discriminated unions and render via the async pipe.
- **Templates**: Use native control flow (`@if`, `@for`, `@switch`) and prefer attribute/class/style bindings over `ngClass`/`ngStyle`. Offload heavy logic to the component class or pure pipes.
- **Forms & Validation**: Use strongly typed Reactive Forms, synchronizing with signals where needed; centralize validators and cross-field rules.
- **Styling**: Tailwind utilities derive from Material design tokens. Introduce new colors, spacing, or typography only through theme token updates plus Tailwind config sync.
- **Services & DI**: Design services around single responsibilities, provide them via `providedIn: 'root'` or feature-level providers, and consume dependencies with `inject()` for tree-shakeable code.
- **Accessibility**: Leverage Material's ARIA support, ensure focus management for custom composites, and validate via automated axe/Lighthouse runs and manual keyboard testing each release.
- **Testing**: Cover signals, services, and pure transforms with unit tests; use Firebase Emulator Suite tests for Firestore rules and Cloud Functions; snapshot test theme-critical UI to prevent visual regressions.

## Delivery Workflow & Quality Gates

- Scope discovery starts with design tokens and data contracts; document updates in `/docs/architecture` before implementation.
- Each feature branch must demonstrate emulator-based verification for Firestore rules and any Cloud Function, plus Angular unit test coverage for new logic.
- CI pipeline runs `ng build`, `ng test --watch=false`, Firebase emulator integration tests, Angular ESLint, Tailwind compilation, and Lighthouse budgets; failures block merge and deployments.
- Release via Firebase Hosting preview channels, followed by automated smoke tests and manual QA sign-off before promoting to production.
- Maintain a changelog of Firebase schema and security rule revisions; link every deployment to its change entries for auditability.

## Governance

- This constitution supersedes conflicting guidance; exceptions require an RFC recorded in `/docs/architecture/exceptions.md` with rollback plans.
- Amendments demand agreement from the architecture working group (frontend lead, backend/serverless lead, design systems lead) and a migration plan for existing code.
- Conduct quarterly audits across architecture, design, and QA to ensure compliance, logging action items and owners.

**Version**: 1.0.0 | **Ratified**: 2025-09-18 | **Last Amended**: 2025-09-18
