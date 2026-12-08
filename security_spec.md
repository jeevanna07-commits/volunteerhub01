# VolunteerHub Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & PII Isolation (`/users/{userId}`)**:
   - Every user profile document ID must strictly equal `request.auth.uid` on creation and match `^[a-zA-Z0-9_\-]+$`.
   - Reading user profiles containing PII (`email`, `phone`, `location`) is restricted strictly to the profile owner (`request.auth.uid == userId`) or a verified administrator (`isAdmin()`).
   - Non-admin users cannot self-assign `role: 'admin'` or `role: 'organizer'` on creation or update.
2. **Activity Ownership & Integrity (`/activities/{activityId}`)**:
   - An activity can only be created if `incoming().organizerId == request.auth.uid` and the user exists in `/users/$(request.auth.uid)`.
   - Public `list` and `get` queries are restricted to `resource.data.status in ['approved', 'completed']`, unless the caller is the activity organizer or an admin.
   - Once an activity reaches terminal status `'completed'` or `'rejected'`, non-admin updates are blocked.
3. **Duplicate Registration Prevention (`/registrations/{registrationId}`)**:
   - `registrationId` must equal `request.auth.uid + '_' + incoming().activityId`, mathematically preventing duplicate registrations for the same user and activity.
   - `exists(/databases/$(database)/documents/activities/$(incoming().activityId))` must hold on creation.
   - Only the participant (`userId`), the activity organizer (`organizerId`), or an admin can read or query a registration.
4. **Verified Hours Integrity (`/volunteer_hours/{recordId}`)**:
   - A volunteer hour record must reference an existing activity (`exists(/databases/$(database)/documents/activities/$(incoming().activityId))`).
   - Once `verificationStatus == 'verified'`, non-admin updates are locked.
5. **Feedback Authenticity (`/feedback/{feedbackId}`)**:
   - Feedback must reference an existing activity and have `userId == request.auth.uid`.
   - Rating must be a number between 1 and 5 inclusive, and comments must be 3 to 1000 characters.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Profile**: `{ uid: "u1", ..., isSuperAdmin: true }` -> Rejected by `hasOnly()`.
2. **Self-Privilege Escalation**: User creates `/users/u1` with `role: "admin"` -> Rejected by `incoming().role == 'volunteer' || isAdmin()`.
3. **Unverified Admin Email Spoof**: Token has `email: "prajwalkb2007@gmail.com"` but `email_verified: false` -> Rejected by `request.auth.token.email_verified == true`.
4. **Cross-User PII Read**: User `u2` attempts `get(/users/u1)` -> Rejected by `isOwner(userId) || isAdmin()`.
5. **Orphaned Registration Creation**: User registers for non-existent `activityId: "ghost_act"` -> Rejected by `exists(/activities/ghost_act)`.
6. **Duplicate Registration Bypass**: User attempts to create `/registrations/random_id` for an already joined activity -> Rejected by `registrationId == request.auth.uid + '_' + incoming().activityId`.
7. **Unbounded Array Bomb**: User updates `interests` with 50 items -> Rejected by `data.interests.size() <= 10`.
8. **1MB String Resource Poisoning**: Attacker sends a 10,000-char string in `activity.title` -> Rejected by `data.title.size() <= 140`.
9. **Client Timestamp Forgery**: Attacker sets `createdAt` to a past timestamp -> Rejected by `incoming().createdAt == request.time`.
10. **Immutable Owner Hijack**: Organizer tries to change `organizerId` on update -> Rejected by `incoming().organizerId == existing().organizerId`.
11. **Terminal State Re-opening**: Organizer attempts to edit an activity whose `status` is `'completed'` -> Rejected by terminal state gate.
12. **Blanket List Scraping**: Attacker runs unconstrained `list` on `/registrations` -> Rejected by `resource.data.userId == request.auth.uid || resource.data.organizerId == request.auth.uid || isAdmin()`.
