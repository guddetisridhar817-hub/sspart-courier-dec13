# Firestore Security Specification — S Spot Courier & Delivery Partner Coordination

## 1. Data Invariants
1. **Direct Customer Rating Create (`/ratings/{ratingId}`)**: Visitors can create public ratings without login, strictly gated by `isValidId(ratingId)` and `isValidTechnicianRating(incoming())` (`timestamp == request.time`). Only verified admins (`isAdmin()`) can update or delete ratings.
2. **Primary Sspart Bookings (`/sspart_bookings/{bookingId}`)**:
   - Strictly enforces the `Booking` schema: `orderNumber`, `ownerUid` (`^cust_[a-zA-Z0-9_\-]+$`), `serviceId` (`^[a-zA-Z0-9_\-]+$`, max 40), `serviceTe`, `serviceEn`, `customer`, `phone` (`^[0-9]{10,15}$`), `address`, `estimatedAmount`, `timeSlot`, `type` (`service | courier`), `status`, `createdAtLabel`, `createdAt == request.time`, `updatedAt == request.time`.
   - Creations start in `'pending'` or `'searching_rider'` with zero `acceptedBy*` or `rating*` fields.
   - Updates follow action-based transitions: partner accept (`pending|searching_rider -> accepted`), partner pickup (`accepted -> picked_up`), partner deliver (`accepted|picked_up -> delivered|completed`), or one-time customer rating (`delivered|completed` without prior `rating` -> sets `rating`, `ratingTags`, `ratingComment`, `ratedAt == request.time`).
   - Terminal states (`delivered`, `completed`, `cancelled`) block further status transitions except by `isAdmin()`, and only allow one-time rating submission when unrated.
   - `ratingTags` array is guarded (`<= 10` elements, element 0 string `<= 50`).
3. **Courier Dispatch Integrity (`/sspart_courier_dispatch/{dispatchId}`)**:
   - Creation requires `status in ['pending', 'searching_rider']`, `ownerUid` (`^cust_...`), `bookingId`, `pickupLocality`, `dropLocality`, `courierMode`, `distanceKm`, `estimatedAmount`, `createdAtLabel`, `createdAt == request.time`, `updatedAt == request.time`.
   - Enforces the same partner state transitions and key allowlists on updates.
4. **Partner Registration & Duty Updates (`/sspart_partners/{userId}`)**:
   - Strictly validates `passwordHash` (`^pbkdf2\$[0-9a-f]{32}\$[0-9a-f]{64}$`), `partnerId` (`^SSP-[0-9]{4}$`), `phone` (`^[0-9]{10,15}$`), `bikeNumber` (2..30), and `uid`.
   - New registrations MUST start with `status == 'pending'` and `isOnline == false`, preventing self-approval escalation.
   - Partner duty/location toggles (`isOnline`, `lat`, `lng`, `lastLocationAt`, `updatedAt`) are allowed ONLY if `existing().status == 'approved'` and `incoming().status == existing().status` and immortal fields (`uid`, `partnerId`, `passwordHash`, `createdAt`) remain unchanged.
   - Partner approval/rejection (`status: 'approved' | 'rejected'`) is strictly restricted to verified admins (`isAdmin()`).
5. **Customer Directory (`/customers/{customerId}`)**:
   - Stores active and registered customer records keyed by `cust_<id>` or `phone_<digits>`.
   - `list` queries on `/customers` are restricted strictly to `isAdmin()` to protect customer PII (phones, emails, addresses, GPS).
   - `get` is restricted to `isAdmin()` or the opaque device `cust_<id>` identifier matching `existing().uid == customerId`.
   - Creates and updates enforce `uid == customerId`, `phone` matching `^([0-9]{10,15})?$`, server timestamps (`lastActive == request.time`, `updatedAt == request.time`), and immutable `createdAt` + `uid`.
6. **Legacy Booking Mirror (`/bookings/{bookingId}`) & Admin Isolation (`/admins/{adminId}`)**:
   - `/bookings` preserves backward-compatible booking tracking; `/admins` is never client-writable.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Empty Customer Name on Rating**: `ratings/r1` with `customerName: ""`.
2. **Shadow / Ghost Field Injection on Booking**: `sspart_bookings/SSC-1001` with extra `isFree: true` or `adminOverride: true`.
3. **Invalid ownerUid Spoof on Booking**: `sspart_bookings/SSC-1002` with `ownerUid: "admin_123"` (missing `cust_` prefix).
4. **Client-Forged Timestamp on Booking**: Creating a booking in `sspart_bookings/SSC-1003` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
5. **State Shortcutting on Booking**: Updating `sspart_bookings/SSC-1003` directly from `status: "pending"` to `status: "delivered"`.
6. **Duplicate Rating Overwrite / Rating Pending Order**: Submitting `rating` on a `pending` booking or overwriting an already rated booking in `sspart_bookings`.
7. **Immortal Field Tampering**: Updating a booking during accept to alter `phone` or `estimatedAmount`.
8. **Document ID Poisoning**: Creating a doc in `sspart_bookings` with an ID > 128 chars or invalid characters (`../hack`).
9. **Partner Self-Approval or Weak Password Hash on Registration**: Creating `sspart_partners/rider_9999999999` with `status: "approved"` or `passwordHash: "plaintext"`.
10. **Unapproved Partner Going Online**: Updating `isOnline: true` on a partner whose `status` is `'pending'`.
11. **Customer List Scraping by Non-Admin**: Calling `list` on `/customers` without verified `isAdmin()` credentials.
12. **Client Admin Escalation**: Writing `/admins/{uid}` from the client SDK.
