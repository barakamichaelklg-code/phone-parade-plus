# PHONEPAY Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & Privilege Escalation Guard**: A `UserPublicProfile` at `/users/{userId}` may only be created or updated by `request.auth.uid == userId` (verified email), with `uid == request.auth.uid`, and `role` strictly restricted to `'client'` or `'vendor'`. Self-assignment of `'admin'` is forbidden, and `role` is immutable by non-admins after creation.
2. **PII Isolation**: Email and phone live exclusively at `/users/{userId}/private/{docId}` (`info`), readable and writable only by the owner (`request.auth.uid == userId && email_verified`) or a verified admin.
3. **Cart & Order Ownership + Terminal Lock**: Every document in `/users/{userId}/cart/{itemId}`, `/users/{userId}/orders/{orderId}`, and `/users/{userId}/comparisons/{comparisonId}` must belong to `userId == request.auth.uid` with `data.userId == request.auth.uid`. Orders cannot be updated once `status` reaches `'delivered'` or `'cancelled'` (except by admin), and users may only transition an order to `'cancelled'` while changing only `['status', 'updatedAt']`.
4. **Temporal & ID Integrity**: Every `createdAt` on create and `updatedAt` on create/update must equal `request.time`. All document IDs and referenced IDs must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars).
5. **Bounded Arrays**: `ComparisonList.productIds` must be a list of `1..3` bounded strings (`size() >= 1 && size() <= 3 && productIds[0] is string`).
6. **Admin-Only System Kill Switch**: Only verified admins (`isAdmin()`) may create or update `/system/status` with `updatedBy == request.auth.uid`, valid `isActive` boolean, bounded `reason` (`1..300` chars), and `request.time` timestamps. No PII may be stored in `/system/status`.
7. **Vendor Listing Ownership**: `/vendor_listings/{listingId}` documents may only be created, modified, or deleted by the verified vendor whose `uid == vendorId` (or an admin), with strict key allowlists, bounded image URLs (`<= 500` chars, no base64 blobs), and `request.time` timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Creating `/users/u1` with `request.auth == null`.
2. **Unverified Email Write**: Creating `/users/u1` with `request.auth.token.email_verified == false`.
3. **Admin Self-Escalation**: Creating `/users/u1` with `{ role: "admin", ... }` or writing `/admins/u1`.
4. **Role Mutability**: Updating `/users/u1` as owner to change `role` from `"client"` to `"vendor"`.
5. **Shadow / Ghost Field Injection**: Creating `/users/u1` with extra key `{ isVerifiedAdmin: true }`.
6. **Cross-Tenant PII Read**: Reading `/users/victimUid/private/info` as `attackerUid`.
7. **ID Poisoning**: Creating `/users/u1/cart/bad$id..with..dots` or a `1500`-char ID.
8. **Backdated Timestamp**: Creating `/users/u1/orders/ord1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Identity Spoofing**: Creating `/users/u1/orders/ord1` with `userId: "otherUser"`.
10. **Terminal State Bypass**: Updating `/users/u1/orders/ord1` when `existing.status == "delivered"` to `"pending"`.
11. **Order Total Tampering**: Updating `totalAmount` on `/users/u1/orders/ord1` as non-admin.
12. **Non-Admin System Shutdown**: Creating or updating `/system/status` (`isActive: false`) by a regular client or unverified user, or injecting `reason` > 300 chars or extra fields.
