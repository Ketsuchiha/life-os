# LifeOS Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Zero-Trust Default Deny**: Every unmapped path under `/databases/{database}/documents` is explicitly denied for reads and writes.
2. **Verified Single-Owner Isolation**: Every user workspace (`/users/{userId}`) and all 9 subcollections (`tasks`, `notes`, `widgets`, `habits`, `goals`, `schedule`, `transactions`, `readingList`, `moodLogs`) are strictly private to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
3. **Master Gate Relational Integrity**: Single-document operations (`get`, `create`, `update`, `delete`) on every subcollection verify parent workspace ownership (`getAfter` on create to support atomic initial workspace seeding; `get` on get/update/delete).
4. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` can never be altered after document creation.
5. **Server-Authoritative Temporal Integrity**: `createdAt == request.time` on `create` and `updatedAt == request.time` on every `create` and `update`.
6. **Strict Schema & Size Enforcement**: Every entity enforces `hasAll` + `hasOnly` on write, `isValidId` on path variables (for `get`, `create`, `update`, `delete`), explicit `.size()` caps on every string and array, and array element type guards.
7. **Zero PII Exposure**: No email, phone, or physical address PII is stored in Firestore documents, and no blanket `isSignedIn()` reads exist.
8. **Secure List Enforcement**: Every `allow list` explicitly validates `resource.data.ownerId == request.auth.uid` without calling `get()` or `exists()`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Yield `PERMISSION_DENIED`)

1. **Cross-Tenant Read**: User B attempts `get('/users/userA/tasks/t-1')`.
2. **Cross-Tenant List**: User B attempts `list('/users/userA/notes')` without matching `ownerId`.
3. **Identity Spoofing on Create**: User A attempts to create `/users/userA/tasks/t-evil` with `ownerId: 'userB'`.
4. **Shadow / Ghost Field Injection on Create**: User A creates a task with an unexpected field `isAdmin: true`.
5. **Shadow Update Injection**: User A updates `/users/userA/notes/n-1` adding ghost key `role: 'superuser'`.
6. **Immutable Field Tampering**: User A updates `/users/userA/widgets/w-tasks` trying to modify `ownerId` or `createdAt`.
7. **Client-Forged Timestamp**: User A creates `/users/userA/tasks/t-time` with a backdated `createdAt` instead of `serverTimestamp()`.
8. **ID Poisoning**: User A writes to `/users/userA/tasks/invalid$id!with/symbols` or a >128-char ID.
9. **Oversized String / Denial-of-Wallet Payload**: User A creates a task with a 10,000-character `title` (exceeds `maxLength: 300`).
10. **Invalid Enum / Value Poisoning**: User A updates a task `priority` to `'CRITICAL_HACK'` or widget `span` to `99`.
11. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/userC`.
12. **Array Overflow / Type Poisoning**: User A updates `/users/userA/notes/n-1` with a `checklist` array exceeding 100 entries or non-map element `[123]`.
