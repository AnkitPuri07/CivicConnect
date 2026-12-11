# Project memory

## Product intent & audience

- Complaint management system with three user roles: ADMIN, STAFF, GENERAL_USER.
- Backend runs at `http://localhost:8080`; frontend is Next.js, expected to call it as an external API (not Next API routes).

## Brand personality & voice

- Nothing inferred yet.

## Visual design & UX direction

- Nothing inferred yet; explicit instruction is to not change UI/design.

## Decisions, constraints & rationale

- Standardized API response wrapper: `{ status, message, data }` where `data` may be object, array, or null depending on endpoint. All response payload access goes through `response.data.data` (never treat `response.data` as raw payload). List endpoints: `data` is an array; fall back to empty list if missing.
- Error handling convention: read `err.response?.data?.message` in catch blocks; this was already consistent across catch sites.
- Backend API contract (source of truth, as provided by user):
  - Admin: GET `/api/admin/complaints/status/{status}`; GET `/api/admin/staff`; PUT `/api/admin/complaints/{complaintId}/assign` with JSON `{ staffId }`; POST `/api/admin/set-user-active-status/{userId}/{isActive}` (form-urlencoded).
  - Auth: POST `/api/auth/login` with JSON `{ email, password }`. Response shape: `{ status: 200, message, data: { token } }` — token at `response.data.data.token`; no user object returned.
  - JWT claims: `sub` (email), `userId`, `role` (ADMIN | STAFF | GENERAL_USER).
  - User: POST `/api/users/complaints` (form-urlencoded); GET `/api/users/complaints/my`; PUT/DELETE `/api/users/complaints/{complaintId}` (form-urlencoded for PUT); POST `/api/users/register` (JSON, role default `GENERAL_USER`); GET `/api/users/user-details`.
  - Staff: GET `/api/staff/assignedComplaints` (token identifies staff); PUT `/api/staff/status/{complaintId}` (form-urlencoded, param `status`).
- Response-unwrapping sweep (applied): complaint lists on admin dashboard (complaints + staff), track page, and staff dashboard now read `response.data.data` with empty-list fallbacks; complaint card update handler passes unwrapped payload; auth context and standalone auth service login/register helpers return unwrapped `data`.
- Auth fix (earlier): all login call sites read `response.data.data.token`; user object rebuilt by decoding JWT claims (backend returns no user object); staff login no longer expects `response.data.staffId`.
- Token storage: localStorage keys `jwt_token`, `admin_token`, `staff_token` (per role), plus global `Authorization: Bearer ...` header. On app start, auth context re-derives user from stored token claims — no backend call on refresh. Logout clears token, header, state.
- Role-based redirects: ADMIN → admin dashboard, STAFF → staff dashboard, GENERAL_USER → complaints tracker. Admin/staff login pages verify role claim and reject mismatched roles.
- Migration history: login consolidated to `/api/auth/login`; staff complaints path has no staff ID; assign uses JSON body; complaint create/update payloads use form-urlencoded (complaintTitle, complaintDescription, complaintLocation, complaintCategory).
- Constraints: minimal-change policy — no UI rewrite, no unnecessary refactoring, no duplicate auth providers/storage, preserve endpoints, HTTP methods, request payloads, auth logic, and architecture. GET requests carry no bodies. JWT auth preserved. Base URL set via shared fallback constant per API file (no centralized axios instance); user declined heavier centralization even though a lightweight response-handling utility was offered as acceptable.
- Endpoints `set-user-active-status` and `user-details` have no current frontend callers; do not invent UI for them.

## Open questions & assumptions

- JWT decoded client-side (claims assumed unverified by frontend); backend validation trusted.
- Assumed backend accepts `status` as form field for staff status updates (not verified against backend source).
- Unconfirmed whether complaints-by-status backend actually needs `staffId` (current GET works without).
- Register payload's `id` field handling not verified against backend.
- The unwrap sweep's runtime correctness (dashboard lists, tracker, login/refresh/logout flows) not yet user-confirmed.
- Wrapper assumption: user asserts all endpoints follow `{ status, message, data }`; individual endpoint `data` shapes (object vs array vs null) were inferred, not verified per-endpoint against backend source.