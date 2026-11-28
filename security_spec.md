# Harmony Interior Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified Firestore document path is strictly denied for both read and write.
2. **Public Non-PII Catalog Visibility**: Only documents with `published == true` in `products`, `fabrics`, and `portfolioItems` are readable/listable by unauthenticated or non-admin visitors. Unpublished drafts are readable only by verified admins.
3. **Verified Admin Writes Only**: Creating, updating, or deleting any product, fabric, or portfolio item requires `request.auth != null`, `request.auth.token.email_verified == true`, and membership in the admin set (bootstrapped owner email `xanmori86@gmail.com` or existing `/admins/{uid}` document).
4. **Relational Integrity (Global Consistency Invariant)**: A `portfolioItems/{photoId}` document cannot be created unless its referenced parent `products/{productId}` exists in Firestore, and its `productId` is immutable after creation.
5. **Identity & Temporal Integrity**: `ownerId` must equal `request.auth.uid` on create and remain immutable on update. `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update.
6. **Strict Schema & Volumetric Bounds**: No extra/shadow fields are permitted (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update). Every string, array, number, and map field enforces explicit type and size limits.
7. **PII Isolation**: `/admins/{adminUid}` contains admin email PII and is readable/writable strictly by verified admins only.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Creation**: Anonymous client attempts to create `/products/roller-spoof`. Expected: `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: User with email `xanmori86@gmail.com` and `email_verified: false` attempts to create `/products/spoof`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Product Create**: Verified admin sends valid product payload plus `"isFeaturedOverride": true`. Expected: `PERMISSION_DENIED`.
4. **Path ID Poisoning**: Verified admin attempts to create `/products/invalid$id!with..chars` or a 200-character ID. Expected: `PERMISSION_DENIED`.
5. **Orphaned Portfolio Record**: Verified admin creates `/portfolioItems/orphan-1` pointing to non-existent `productId: "nonexistent-prod"`. Expected: `PERMISSION_DENIED`.
6. **Immutable `ownerId` Tampering**: Verified admin updates `/products/roller-blinds` attempting to change `ownerId` to `"attacker-uid"`. Expected: `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: Verified admin creates `/fabrics/dimout-1` with a backdated client timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
8. **Array Overflow DoS**: Verified admin sends `highlights` array with 15 elements (limit is 10). Expected: `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: Verified admin updates `/fabrics/dimout-1` setting `pricePerSqm: "free"` (string instead of number) or `pricePerSqm: -500`. Expected: `PERMISSION_DENIED`.
10. **PII Blanket Read on Admins**: Authenticated non-admin attempts `get` or `list` on `/admins/admin-uid`. Expected: `PERMISSION_DENIED`.
11. **Self-Assigned Admin Escalation**: Authenticated non-admin attempts to create `/admins/{ownUid}`. Expected: `PERMISSION_DENIED`.
12. **Unpublished Draft Scraping**: Unauthenticated visitor attempts `get` on `/products/draft-prod` where `published: false`. Expected: `PERMISSION_DENIED`.
