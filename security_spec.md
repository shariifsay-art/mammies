# Security Specification — Mammies Firestore Rules

## 1. Data Invariants
1. Default-deny catch-all at root (`match /{document=**} { allow read, write: if false; }`).
2. Verified Google authentication required (`request.auth != null && request.auth.token.email_verified == true`) for all user/family writes and private reads.
3. Bootstrapped Super Admin (`shariifsay@gmail.com` verified) and `/admins/{uid}` documents are the sole authorities for `/config/app`, `/problems/{problemId}`, `/admins/{adminId}`, and modifying other users' `plan`, `role`, or `status`.
4. Users CANNOT self-elevate `plan` to `'pro'` or `role` to `'admin'` during `/users/{userId}` creation or self-update.
5. Child devices CANNOT impersonate another `parentUid` during pairing: `/children/{childId}` creation by a child requires an existing active `/pairings/{code}` matching `parentUid`.
6. Child devices CANNOT self-unlock (`isLocked`) or extend `allowedMinutes` during Tier 2 telemetry updates.
7. `/users/{userId}` PII is strictly private to `isOwner(userId)` or `isAdmin()` (no blanket `isSignedIn()` reads or lists).
8. Every `allow list` validates `resource.data` directly without `get()` or `exists()`.
9. `/users/{userId}/familyMembers/{memberId}` and `/users/{userId}/journalEntries/{entryId}` are private to `isOwner(userId)` or `isAdmin()`; creating a journal entry requires `exists(...)` on the referenced `memberId` box inside the same user's `familyMembers`, and `memberId` + `userId` are immutable on update.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated write to `/config/app`.
2. Regular user updating `/users/{uid}` with `{ plan: 'pro' }` or `{ role: 'admin' }`.
3. User creating `/users/{uid}` with `role: 'admin'` or `plan: 'pro'`.
4. User updating `/users/{otherUid}` or reading `/users/{otherUid}`.
5. User creating `/admins/{uid}` to promote themselves.
6. Spoofed admin token where `email == 'shariifsay@gmail.com'` but `email_verified == false`.
7. Shadow field injection `{ displayName: 'Sara', isVerified: true }` on `/users/{uid}`.
8. Oversized string (> 200 chars in `displayName` or > 128 chars in document ID).
9. Child device updating `{ isLocked: false }` or `{ allowedMinutes: 999 }` on `/children/{childId}`.
10. Child device creating `/children/{childId}` with fake `parentUid` not matching `/pairings/{code}`.
11. User writing client-faked timestamp `createdAt` != `request.time`.
12. Non-owner reading/listing `/users/{otherUid}/feedLogs`, `/users/{otherUid}/familyMembers`, or `/users/{otherUid}/journalEntries`.
13. Creating a `/users/{uid}/journalEntries/{entryId}` pointing to a non-existent `memberId` or mutating `memberId` on update.
14. Injecting oversized `content` (> 2000 chars) or invalid `eventDate` format into `journalEntries`.

