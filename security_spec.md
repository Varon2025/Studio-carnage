# Security Specification — Trait Rapide Real-Time Rooms (Firestore)

## 1. Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied for both read and write.
2. **Verified Auth Mandatory**: Every read and write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **No Room Enumeration**: Listing `/traitRapideRooms` is strictly forbidden (`allow list: if false`). Players can only access a room if they possess its exact 4-character `roomCode` matching `^[A-Z2-9]{4}$`.
4. **Master Gate**: Every read/write on `/traitRapideRooms/{roomCode}/players/{playerId}` and `/traitRapideRooms/{roomCode}/submissions/{submissionId}` checks parent room existence via `exists()` / `get()`.
5. **Immutable Identity & Timestamps**: `hostUid`, `createdAt`, `uid`, `joinedAt`, and `submittedAt` can never be modified after creation, and all timestamp fields must strictly equal `request.time`.
6. **Bounded Shapes**: All strings enforce exact `.size()` bounds (`code == 4`, `name <= 24`, `secretWord <= 80`, IDs `<= 64` matching `^[a-zA-Z0-9_\-]+$`), arrays enforce `.size() <= 6` (`manualFinisherIds`) or `.size() <= 160` (`strokes`), and no unknown/shadow fields are accepted (`hasOnly(...)`).
7. **Action-Based Updates & Terminal State Locking**: Updates to a room are partitioned into explicit actions (`join_count_sync`, `finish_token_or_stop`, `host_game_transition`, `host_restart_game`) with exact `affectedKeys().hasOnly(...)` allowlists. Once `phase == 'game_over'`, only `host_restart_game` (by `hostUid`) can reset the room to `lobby`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Room Read**: `GET /traitRapideRooms/K7MP` with `auth == null` -> DENIED.
2. **Unverified Email Spoof**: `CREATE /traitRapideRooms/K7MP` with `email_verified == false` -> DENIED.
3. **Room Collection Scraping**: `LIST /traitRapideRooms` by any authenticated user -> DENIED (`allow list: if false`).
4. **Oversized/Poisoned Document ID**: `CREATE /traitRapideRooms/INVALID_123456` -> DENIED (`isValidRoomCode`).
5. **Identity Spoofing on Room Create**: `CREATE /traitRapideRooms/K7MP` with `hostUid: "other-uid"` != `request.auth.uid` -> DENIED.
6. **Shadow Field Injection on Room Create**: `CREATE /traitRapideRooms/K7MP` containing extra key `isAdmin: true` -> DENIED (`hasOnly`).
7. **Client Timestamp Forgery**: `CREATE /traitRapideRooms/K7MP` with `createdAt` != `request.time` -> DENIED.
8. **Host Hijacking Update**: Non-host tries to update `hostUid` or `phase` to `guessing` -> DENIED (`hostUid` immutable & host-only transition).
9. **Orphaned Player Create**: `CREATE /traitRapideRooms/ZZZZ/players/p1` when parent room `ZZZZ` does not exist -> DENIED (Master Gate `exists()`).
10. **Score Self-Inflation**: Non-host player updates their own `/players/{playerId}` with `{ score: 99 }` -> DENIED (`affectedKeys().hasOnly(['name', 'updatedAt'])`).
11. **Stroke Array Overflow (DoW)**: `CREATE /traitRapideRooms/K7MP/submissions/1_p1` with 200 strokes (> 160 max) -> DENIED.
12. **Terminal State Mutation**: Non-host tries to update a room whose `existing().phase == 'game_over'` -> DENIED (Terminal State Lock).
