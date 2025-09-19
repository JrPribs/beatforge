# Contracts: MPC-Inspired UI Feature

This UI feature does not introduce external HTTP APIs. Interactions are entirely client-side with Firebase SDKs.

## Firebase Scopes (context only)
- Auth: Anonymous/Email or provider sign-in (recording/advanced only)
- Firestore: Future features will define collections for projects/patterns; not required for UI shell
- Storage: Future features may store user samples; not required for this UI shell

Contract tests are not applicable for this UI-only scope. Service and integration tests will be defined when data interactions are introduced.
