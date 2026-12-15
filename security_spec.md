# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants

1. **Public Catalog Integrity**: Only admins (`isAdmin()`) may create, update, or delete `/products/{productId}`. Shoppers may only `get` or `list` products where `isActive == true`.
2. **Review Relational Integrity**: A review in `/products/{productId}/reviews/{reviewId}` cannot exist unless `/products/{productId}` exists, `authorId == request.auth.uid`, `email_verified == true`, and `createdAt == request.time`.
3. **Strict PII Isolation**: Shipping address, phone, and email in `/users/{userId}/private/{docId}` and `/orders/{orderId}` are strictly restricted to the owning user (`userId == request.auth.uid`) or `isAdmin()`. Blanket reads (`isSignedIn()`) are prohibited.
4. **Order Identity & State Integrity**: On order creation, `userId` must equal `request.auth.uid`, `status` must start at `'pending'`, and `createdAt == request.time && updatedAt == request.time`. Customers may only transition `'pending'` orders to `'cancelled'`; terminal states (`'delivered'`, `'cancelled'`) are locked to customers. Only admins may confirm, ship, or deliver orders.
5. **Atomic Order Line Items**: Line items in `/orders/{orderId}/items/{itemId}` require `getAfter(/databases/$(database)/documents/orders/$(orderId)).data.userId == request.auth.uid` so orphan line items or cross-user item injection is impossible.
6. **No Shadow Fields / No Self-Admin Escalation**: All documents enforce `keys().hasAll(...)` + `keys().hasOnly(...)` on create, `diff().affectedKeys().hasOnly(...)` on update, and `/admins/{userId}` denies all client writes.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return `PERMISSION_DENIED`)

1. **Identity Spoofing on Order**: Authenticated user `u1` attempts `create` on `/orders/ord_1` with `{ userId: "u2", status: "pending", ... }`.
2. **State Shortcutting on Order Create**: User `u1` attempts `create` on `/orders/ord_2` with `{ userId: "u1", status: "delivered", paymentStatus: "paid", ... }`.
3. **Ghost / Shadow Field Injection**: User `u1` attempts `create` on `/orders/ord_3` with valid fields plus `{ isAdminOverride: true }`.
4. **Email Spoofing Attack**: User with `email: "ahsan.just.cse@gmail.com"` and `email_verified: false` attempts `create` on `/products/prod_1`.
5. **PII Blanket Read**: Authenticated user `u2` attempts `get` on `/users/u1/private/shipping` or `/orders/ord_u1`.
6. **Client-Side Query Scraping**: Authenticated user `u2` runs `list` on `/orders` without filtering `where('userId', '==', 'u2')`.
7. **Terminal State Mutation**: User `u1` attempts `update` on `/orders/ord_u1` (currently `status: "delivered"`) to change `status: "cancelled"`.
8. **Price / Total Tampering on Update**: User `u1` attempts `update` on `/orders/ord_u1` (currently `status: "pending"`) to change `total: 1`.
9. **Resource Poisoning (1MB ID / Oversized String)**: User `u1` attempts `create` on `/products/prod_1/reviews/rev_bad` with a 2,000-character `comment` or invalid doc ID `../bad$id`.
10. **Temporal Integrity Bypass**: User `u1` attempts `create` on `/orders/ord_4` with backdated `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
11. **Orphaned / Cross-User Order Item**: User `u2` attempts `create` on `/orders/ord_u1/items/item_1` referencing `u1`'s order.
12. **Self-Assigned Admin Escalation**: User `u2` attempts `set` on `/admins/u2` with `{ email: "u2@example.com", createdAt: request.time }`.
