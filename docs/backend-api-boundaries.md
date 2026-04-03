# Backend API Boundaries

This repository now supports two clearly separated backend surfaces.

## 1) Admin backend (for this admin frontend)

- Canonical routes: `/api/admin/...`
- Auth routes: `/api/admin/auth/...`
- Server implementation: `src/server/admin/...`

Examples:
- `POST /api/admin/auth/login`
- `GET /api/admin/auth/profile`

## 2) Web/Student backend (for external web repo)

- Canonical routes: `/api/web/v1/...`
- Auth routes: `/api/web/v1/auth/...`
- Server implementation: `src/server/web/...`

Examples:
- `POST /api/web/v1/auth/signup`
- `POST /api/web/v1/auth/login`
- `PATCH /api/admin/students/{studentId}/approval` (admin action for student review)

## 3) Shared backend utilities

- Shared code only (no audience-specific business logic)
- Location: `src/server/shared/...`
- Example: crypto/hash helpers in `src/server/shared/security.js`

## Compatibility note

Legacy admin routes still exist at `/api/auth/...` only as compatibility wrappers.
They re-export handlers from `/api/admin/auth/...`.

New development should always use:
- `/api/admin/...` for admin
- `/api/web/v1/...` for web/student

## Rules for future contributors

- Do not put admin logic inside `src/server/web`.
- Do not put student/web logic inside `src/server/admin`.
- Keep contracts and validation separated by audience.
- Move only genuinely reusable helpers into `src/server/shared`.
