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
  - Auth: POST `/api/auth/login` with JSON `{ email, password }`.
  - User: POST `/api/users/complaints` (form-urlencoded); GET `/api/users/complaints/my`; PUT/DELETE `/api/users/complaints/{complaintId}` (form-urlencoded for PUT); POST `/api/users/register` (JSON, role default `GENERAL_USER`, `isActive` per backend defaults); GET `/api/users/user-details`.
  - Staff: GET `/api/staff/assignedComplaints` (no staff ID in URL — token identifies staff); PUT `/api/staff/status/{complaintId}` (form-urlencoded, param name `status`).
- Migration changes applied (2024 turn):
  - Login consolidated from role-specific endpoints (`/api/users/login`, `/api/admin/login`, `/api/staff/login`) to `/api/auth/login` across 5 call sites (auth context, auth service, three login pages).
  - Staff assigned-complaints path changed from `/api/staff/{id}/assignedComplaints` to no-ID version.
  - Assign complaint changed from path-param staffId to JSON body.
  - Create/update complaint payloads converted from JSON to `application/x-www-form-urlencoded` (fields: complaintTitle, complaintDescription, complaintLocation, complaintCategory).
- Constraints: minimal-change policy — do not rewrite UI, business logic, naming, or correct endpoints. JWT auth preserved. GET requests should not carry bodies; complaints-by-status `staffId` left as-is (works via path param, no body).
- Base URL `http://localhost:8080` is set via a shared fallback constant in each API file (no centralized axios instance/env var found).
- Endpoints `set-user-active-status` and `user-details` have no current frontend callers; do not invent UI for them.

## Open questions & assumptions

- Assumed backend accepts `status` as the form field name for staff status updates (per existing integration, not verified against backend source).
- Unconfirmed whether complaints-by-status backend actually needs `staffId` (spec listed it; current GET works without).
- Register payload's `id` field handling (auto-generated vs. user-supplied) not verified against backend.
- No centralized API client exists; whether one should be introduced is undecided (user prefers minimal changes, so not done).