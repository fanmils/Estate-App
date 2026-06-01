# App Documentation

A running log of features removed, added, or deferred during development.

---

## Email Verification

**Status:** Temporarily removed  
**Date:** 2026-04-25

### What was removed
- On registration, users were created with `isEmailVerified: false`
- A 24-hour token was generated and stored in the `EmailVerificationToken` table
- An email (via Resend) was meant to be sent with a verification link (`/auth/verify-email/:token`)
- Login was blocked for users with `isEmailVerified: false`

### Current behaviour
- Users are created with `isEmailVerified: true` — they can log in immediately after registering
- No verification email is sent

### Files changed
- `backend/src/auth/auth.service.ts` — `register()` now sets `isEmailVerified: true`; login check for unverified users removed

### How to re-enable
1. In `register()`, remove `isEmailVerified: true` from the user create call
2. Restore the token generation and `emailVerificationToken` record creation
3. Wire up Resend to send the verification email
4. Restore the `isEmailVerified` check in `login()` that throws `401` for unverified users
