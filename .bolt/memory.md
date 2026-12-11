# Project memory

## Product intent & audience

- Complaint management system with three user roles: ADMIN, STAFF, GENERAL_USER.
- Backend runs at `http://localhost:8080`; frontend is Next.js, expected to call it as an external API (not Next API routes).

## Brand personality & voice

- Nothing inferred yet.

## Visual design & UX direction

- Nothing inferred yet; explicit instruction is to not change UI/design.

## Decisions, constraints & rationale

- Backend API contract (source of truth, as provided by user):
  - Admin: GET `/api/admin/complaints/status/{status}`; GET `/api/admin/staff`; PUT `/api/admin/complaints/{complaintId}/assign` with JSON `{ staffId }`; POST `/api/admin/set-user-active-status/{userId}/{isActive}` (form-urlencoded).
  - Auth: POST `/api/auth/login` with JSON `{ email, password }`. Response shape: `{ status: 200, message, data: { token } }` — token at `response.data.data.token`; no user object returned.
  - JWT claims: `sub` (email), `userId`, `role` (ADMIN | STAFF | GENERAL_USER).
  - User: POST `/api/users/complaints` (form-urlencoded); GET `/api/users/complaints/my`; PUT/DELETE `/api/users/complaints/{complaintId}` (form-urlencoded for PUT); POST `/api/users/register` (JSON, role default `GENERAL_USER`); GET `/api/users/user-details`.
  - Staff: GET `/api/staff/assignedComplaints` (token identifies staff); PUT `/api/staff/status/{complaintId}` (form-urlencoded, param `status`).
- Auth fix applied: all login call sites (shared auth context, main/admin/staff login pages) previously read `response.data.token` (undefined) → token never saved → bounce back to login. Now they read `response.data.data.token`; user object is rebuilt by decoding JWT claims (backend returns no user object). Staff login no longer expects `response.data.staffId` (backend doesn't return it).
- Token storage: localStorage keys `jwt_token`, `admin_token`, `staff_token` (per role), plus global `Authorization: Bearer ...` header. On app start, auth context re-derives user from stored token claims — no backend call on refresh. Logout clears token, header, state.
- Role-based redirects: ADMIN → admin dashboard, STAFF → staff dashboard, GENERAL_USER → complaints tracker. Admin/staff login pages verify role claim and reject mismatched roles.
- Migration changes (earlier): login consolidated to `/api/auth/login`; staff complaints path has no staff ID; assign uses JSON body; complaint create/update payloads use form-urlencoded (complaintTitle, complaintDescription, complaintLocation, complaintCategory).
- Constraints: minimal-change policy — no UI rewrite, no duplicate auth providers/storage, preserve endpoints and architecture. GET requests carry no bodies. JWT auth preserved. Base URL set via shared fallback constant per API file (no centralized axios instance).
- Endpoints `set-user-active-status` and `user-details` have no current frontend callers; do not invent UI for them.

## Open questions & assumptions

- JWT decoded client-side (claims assumed unverified by frontend); backend validation trusted.
- Assumed backend accepts `status` as form field for staff status updates (not verified against backend source).
- Unconfirmed whether complaints-by-status backend actually needs `staffId` (current GET works without).
- Register payload's `id` field handling not verified against backend.
- No centralized API client; introducing one is undecided (user prefers minimal changes).
- Live end-to-end login/refresh/logout flow not yet user-confirmed after the auth fix.