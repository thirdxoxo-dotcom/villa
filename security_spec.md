# Villa Paradise Security Specification (Phase 0)

## 1. Data Invariants
1. **Canonical Venue Lock**: Every document across `villa-paradise-spaces`, `villa-paradise-bookings`, `villa-paradise-inquiries`, `villa-paradise-users`, and `villa-paradise-admins` MUST carry `venueId == "villa-paradise"`, matching the `villa-paradise` Firestore database ID.
2. **Identity Integrity**: Users can only create `villa-paradise-bookings` and `villa-paradise-inquiries` with `userId == request.auth.uid` and `request.auth.token.email_verified == true`. Users can only create their own `villa-paradise-users/{userId}` document with `role == "guest"`.
3. **Referential Integrity**: A booking in `villa-paradise-bookings` cannot be created unless `spaceId` resolves to an existing document in `villa-paradise-spaces`.
4. **PII Isolation**: User profiles (`villa-paradise-users`), bookings (`villa-paradise-bookings`), and inquiries (`villa-paradise-inquiries`) contain PII (`email`, `phone`, `guestEmail`) and are strictly readable only by the document owner or a verified Villa Paradise admin (`isAdmin()`).
5. **State Machine & Terminal Locking**: Bookings always start at `status == "pending"`. Regular owners may only transition their own `pending` booking to `cancelled` (modifying only `status` and `updatedAt`). Once `confirmed`, `completed`, or `cancelled`, only a verified admin may modify the booking.
6. **Admin RBAC**: Admin privileges are derived exclusively from `villa-paradise-admins/{uid}` existence or the verified bootstrap owner email (`thirdxoxo@gmail.com` with `email_verified == true`), never from client-writable `role` fields on `villa-paradise-users`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Booking Create**: `{ ..., "isVipOverride": true }` -> Rejected by `keys().hasOnly(...)`.
2. **Self-Assigned Admin Role on Signup**: `villa-paradise-users/{uid}` with `{ ..., "role": "admin" }` -> Rejected by `incoming().role == 'guest'`.
3. **Unverified Email Spoof**: Signed-in user with `email: "thirdxoxo@gmail.com"` and `email_verified: false` -> Rejected by `request.auth.token.email_verified == true`.
4. **Cross-Tenant / Spoofed Booking Owner**: `villa-paradise-bookings/{id}` created with `userId: "victim-uid"` -> Rejected by `incoming().userId == request.auth.uid`.
5. **Orphaned Space Reference**: Booking with `spaceId: "nonexistent-space-999"` -> Rejected by `exists(/databases/$(database)/documents/villa-paradise-spaces/$(incoming().spaceId))`.
6. **Client-Forged Timestamp**: Booking created with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> Rejected by `incoming().createdAt == request.time`.
7. **Status Shortcut on Create**: Booking created directly with `status: "confirmed"` -> Rejected by `incoming().status == 'pending'`.
8. **Price Tampering on Owner Update**: Owner updates `estimatedTotalUsd: 1` alongside cancelling a pending booking -> Rejected by `affectedKeys().hasOnly(['status', 'updatedAt'])`.
9. **Terminal State Violation**: Owner attempts to reopen a `cancelled` or `completed` booking back to `pending` -> Rejected by `existing().status == 'pending' && incoming().status == 'cancelled'`.
10. **Path ID Poisoning**: Document creation with 1500-char ID or invalid characters (`../admin`) -> Rejected by `isValidId(id)`.
11. **PII Blanket Read**: Non-admin authenticated user calls `get` or `list` on `villa-paradise-users` or `villa-paradise-bookings` without owner match -> Rejected by `isOwnerOrAdmin`.
12. **Array Exhaustion**: Space document created with 50 amenities or non-string element `[123]` -> Rejected by `data.amenities.size() <= 10 && data.amenities[0] is string`.
