# Security Specification — Atelier Carnage Firestore (Trait Rapide + Family Studio DB)

## 1. Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied for both read and write.
2. **Verified Auth Mandatory**: Every read and write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Strict Owner Isolation (`/users/{userId}/...`)**: Every Family Studio document (`studio`, `customWords`, `customChallenges`, `customPrompts`, `missions`) enforces `request.auth.uid == userId`, `incoming().ownerUid == request.auth.uid`, and `resource.data.ownerUid == request.auth.uid` on both single-doc operations and `allow list` queries. Zero cross-user reads or list scraping.
4. **No Room Enumeration (`/traitRapideRooms`)**: Listing `/traitRapideRooms` is strictly forbidden (`allow list: if false`). Players can only access a room if they possess its exact 4-character `roomCode` matching `^[A-Z2-9]{4}$`.
5. **Master Gate**: Every read/write on `/traitRapideRooms/{roomCode}/players/{playerId}` and `/traitRapideRooms/{roomCode}/submissions/{submissionId}` checks parent room existence via `exists()` / `get()`.
6. **Immutable Identity & Timestamps**: `ownerUid`, `hostUid`, `createdAt`, `uid`, `joinedAt`, and `submittedAt` can never be modified after creation, and all timestamp fields must strictly equal `request.time`.
7. **Bounded Shapes & Anti-Update-Gap**: Every `create` and `update` calls an `isValid[Entity]` validation blueprint enforcing exact `hasAll` / `hasOnly` keys, `.size()` bounds on every string and list, regex guards on all IDs (`^[a-zA-Z0-9_\-]+$`), and explicit action-based `affectedKeys().hasOnly(...)` allowlists.
8. **Terminal State Locking**:
   - In `traitRapideRooms`: once `phase == 'game_over'`, only `hostUid` resetting to `lobby` is allowed.
   - In `missions`: once `status == 'completed'`, only reopening (`status: 'active'`, `completedAtIso: ''`) or updating reference images / Gemini tips by the verified owner is permitted via explicit action branches.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Room or Mission Read**: `GET /users/u1/missions/m1` or `GET /traitRapideRooms/K7MP` with `auth == null` -> DENIED.
2. **Unverified Email Spoof**: `CREATE /users/u1/customWords/w1` with `email_verified == false` -> DENIED.
3. **Cross-User Studio Access**: User `u2` tries `GET` or `LIST /users/u1/missions` -> DENIED (`isOwner(userId)` + `resource.data.ownerUid == request.auth.uid`).
4. **Room Collection Scraping**: `LIST /traitRapideRooms` by any authenticated user -> DENIED (`allow list: if false`).
5. **Oversized/Poisoned Document ID**: `CREATE /users/u1/customWords/BAD$$ID!!...` -> DENIED (`isValidId`).
6. **OwnerUid Spoofing**: User `u1` creates `/users/u1/missions/m1` with `ownerUid: "u2"` -> DENIED.
7. **Shadow Field Injection**: `CREATE /users/u1/customWords/w1` containing extra key `isAdmin: true` -> DENIED (`hasOnly`).
8. **Client Timestamp Forgery**: `CREATE /users/u1/missions/m1` with `createdAt` != `request.time` -> DENIED.
9. **Reference Image Payload Overflow (DoW)**: `CREATE /users/u1/missions/m1` with 15 reference images (> 10 max) or a 200KB `dataUrl` (> 80000 chars) -> DENIED.
10. **Invalid Word Category Injection**: `CREATE /users/u1/customWords/w1` with `category: "hacked_cat"` -> DENIED (strict category enum).
11. **Host Hijacking Update**: Non-host tries to update `hostUid` on `/traitRapideRooms/K7MP` -> DENIED (`hostUid` immutable & host-only transition).
12. **Score Self-Inflation**: Non-host player updates their own `/traitRapideRooms/K7MP/players/p1` with `{ score: 99 }` -> DENIED.
