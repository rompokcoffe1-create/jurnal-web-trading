# Security Specification — JurnalFX Pro

Zero-Trust, Owner-Only Firestore architecture. **No admin mode, no cross-user data visibility.**

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`accounts`, `trades`, `playbooks`, `dailyNotes`) belongs strictly to `userId` (`ownerId == userId == request.auth.uid`).
2. `request.auth != null && request.auth.token.email_verified == true` is enforced on all operations.
3. A `Trade` cannot be created unless its referenced `accountId` exists under `/users/{userId}/accounts/{accountId}`.
4. `ownerId` and `createdAt` are immutable on every entity update.
5. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. Every string field has strict `.size()` bounds; every array field (`rules`) is capped at `<= 12` elements with type/length validation on element 0 when non-empty.
7. `screenshotUrl` accepts only empty string or `https://` URLs up to 500 characters (prevents `javascript:` XSS and base64 Firestore bloat).
8. Document IDs are hardened with `isValidId()` matching `^[a-zA-Z0-9_\-]+$`, max 128 chars; `dateId` strictly matches `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`.
9. No shadow fields allowed on create (`hasAll` + `hasOnly`) or update (`affectedKeys().hasOnly`).
10. All `allow list` rules explicitly verify `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get /users/userA/trades/t1`.
2. **Cross-Tenant List**: User B attempts `list /users/userA/trades`.
3. **Owner Spoofing on Create**: User A attempts `create /users/userA/trades/t1` with `{ ownerId: "userB" }`.
4. **Shadow / Ghost Field Injection**: User A attempts `create /users/userA` with `{ isAdmin: true, ... }`.
5. **Unverified Email Spoof**: Request with `email_verified: false` attempts any read/write under `/users/userA`.
6. **Orphaned Trade Create**: User A attempts `create /users/userA/trades/t2` with `accountId: "non_existent_acc"`.
7. **Immutable Field Mutation**: User A attempts `update /users/userA/trades/t1` modifying `ownerId` or `createdAt`.
8. **Timestamp Forgery**: User A attempts `create /users/userA/accounts/a1` with client-supplied past timestamp instead of `serverTimestamp()`.
9. **ID Poisoning**: User A attempts `create /users/userA/trades/../../other` or a 200-char ID.
10. **Base64 / Payload Bloat**: User A attempts `create /users/userA/trades/t3` with `notes` > 2000 chars or `screenshotUrl` containing `data:image/png;base64,...`.
11. **Playbook Array Overflow**: User A attempts `create /users/userA/playbooks/p1` with 13 items in `rules`.
12. **Value Poisoning on Update**: User A attempts `update /users/userA/trades/t1` setting `pnl: "not-a-number"` or `status: "HACKED"`.
