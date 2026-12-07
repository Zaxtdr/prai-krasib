# Security Specification — พรายกระซิบ (Phrai Krasip)

## 1. Data Invariants
1. Default-deny catch-all (`match /{document=**}`) blocks all unspecified paths.
2. Zero PII (emails, phone numbers, addresses) is stored in any public collection (`reviews`, `comments`, `appStats`).
3. Every write operation requires an authenticated Firebase session (`request.auth != null`) via either Firebase Anonymous Auth (`sign_in_provider == 'anonymous'`) for frictionless mobile/WebView reviews or verified Google Auth (`email_verified == true`). Admin moderation (`isBootstrapAdmin()`) strictly requires `email_verified == true` and `email == 'ryojung2558@gmail.com'`.
4. Every string field enforces strict `.size()` bounds synchronized verbatim with `firebase-blueprint.json`.
5. Every timestamp (`createdAt`, `updatedAt`) is strictly validated against `request.time`.
6. Subcollections (`likes`, `comments`) enforce the Master Gate by verifying the parent `/reviews/{reviewId}` document exists.
7. Liking/unliking a review enforces atomicity (`existsAfter` / `!existsAfter`) with `likesCount` incrementing/decrementing by strictly 1.
8. `memberVisits/{userId}` is strictly owner-only (`request.auth.uid == userId`).
9. `appStats/global` updates are restricted to exact `+1` increments per action with strict `affectedKeys().hasOnly(...)` allowlists.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Review Create**: Creating `/reviews/rev1` with `auth: null` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Review**: Creating `/reviews/rev2` with `authorId != request.auth.uid` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Creating `/reviews/rev3` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Oversized Message Payload**: Creating `/reviews/rev4` with `message.length > 500` -> `PERMISSION_DENIED`.
5. **Client-Forged Timestamp**: Creating `/reviews/rev5` with client-provided `createdAt != request.time` -> `PERMISSION_DENIED`.
6. **Pre-Inflated Likes on Create**: Creating `/reviews/rev6` with `likesCount: 999` -> `PERMISSION_DENIED`.
7. **Unauthorized Review Edit**: Non-author updating `message` on another user's review -> `PERMISSION_DENIED`.
8. **Desynchronized Like Count Bump**: Updating `likesCount: existing + 1` without creating `/likes/$(uid)` atomically -> `PERMISSION_DENIED`.
9. **Rating Value Poisoning**: Updating `rating: 99` or `rating: "five"` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Creating `/reviews/bad..id/../../` with invalid characters -> `PERMISSION_DENIED`.
11. **Member Visit Snooping**: Authenticated user reading another user's `/memberVisits/{otherUid}` -> `PERMISSION_DENIED`.
12. **Counter Tampering**: Setting `/appStats/global.totalUsers` to `999999` instead of `+1` -> `PERMISSION_DENIED`.
