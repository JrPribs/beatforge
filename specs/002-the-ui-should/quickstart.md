# Quickstart: MPC-Inspired UI (Angular 20 + Firebase)

1. Install dependencies
   - Node 20+
   - `npm ci`

2. Run the app
   - `npm start`
   - Open http://localhost:4200

3. Dev settings
   - Angular 20, signals, zoneless change detection
   - Angular Material (M3) + Tailwind CSS
   - Images via `NgOptimizedImage`

4. Firebase setup (for when auth gating is wired)
   - Create a Firebase project; enable Auth (Anonymous + chosen provider)
   - Add web app config to environment
   - Use Firebase Emulator Suite for local testing (Auth/Firestore/Storage)

5. Accessibility & Performance
   - Verify pad focus/keyboard interaction
   - Lighthouse: aim for 90+ scores; WCAG AA contrast
   - Check pad latency subjective feel under 20–35 ms

6. Design references
   - See `prompt-images/` for MPC visuals used as inspiration
