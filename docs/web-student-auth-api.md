# Web Student Auth API (v1)

Base namespace for student portal APIs in this repo:

- `/api/web/v1/...`

## CORS

Set `WEB_CORS_ORIGINS` on this backend (comma-separated frontend origins), for example:

- `WEB_CORS_ORIGINS=http://localhost:3001,https://your-student-portal.vercel.app`

## Account status values

- `PENDING_REVIEW`: student signed up, waiting for admin approval
- `APPROVED`: student can login
- `REJECTED`: student cannot login

## 1) Student Signup

- Method: `POST`
- Endpoint: `/api/web/v1/auth/signup`
- Content-Type: `application/json` or `multipart/form-data`

Request body:

```json
{
  "profileImageUrl": "https://.../avatar.jpg",
  "firstName": "Aarav",
  "lastName": "Sharma",
  "grade": "8",
  "email": "aarav@example.com",
  "phone": "+919876543210",
  "address": "123 Green Street",
  "gender": "male",
  "city": "Pune",
  "state": "Maharashtra",
  "password": "Test@123",
  "password_confirmation": "Test@123"
}
```

If using `multipart/form-data`:

- Send text fields with same names (`firstName`, `lastName`, `grade`, etc.)
- For image, backend accepts any one of:
- `profileImage` (file)
- `image` (file)
- `profileImageUrl` (either file or `https://...` URL string)
- `password_confirmation` (or `confirmPassword`) is required

Success response:

```json
{
  "ok": true,
  "message": "Signup successful. Your account is under review and will be activated after admin approval.",
  "requestAccepted": true,
  "accountStatus": "PENDING_REVIEW",
  "student": {
    "id": "...",
    "profileImageUrl": "...",
    "firstName": "Aarav",
    "lastName": "Sharma",
    "grade": "8",
    "email": "aarav@example.com",
    "phone": "+919876543210",
    "address": "123 Green Street",
    "gender": "male",
    "city": "Pune",
    "state": "Maharashtra",
    "accountStatus": "PENDING_REVIEW",
    "reviewedAt": null,
    "reviewNote": ""
  }
}
```

## 2) Student Login

- Method: `POST`
- Endpoint: `/api/web/v1/auth/login`
- Content-Type: `application/json`

Request body:

```json
{
  "email": "aarav@example.com",
  "password": "Test@123"
}
```

Success response (only when `APPROVED`):

```json
{
  "ok": true,
  "message": "Welcome Aarav, login successful.",
  "accessToken": "<student-session-token>",
  "session": {
    "expiresAt": "2026-04-10T10:00:00.000Z"
  },
  "student": {
    "id": "...",
    "accountStatus": "APPROVED"
  }
}
```

Blocked response (pending/rejected):

```json
{
  "error": "Your account is under review. You can login after admin approval.",
  "accountStatus": "PENDING_REVIEW"
}
```

## 3) Admin Approval API

- Method: `PATCH`
- Endpoint: `/api/admin/students/{studentId}/approval`
- Header: `Authorization: Bearer <admin-access-token>`
- Content-Type: `application/json`

Request body:

```json
{
  "status": "APPROVED",
  "reviewNote": "Verified details"
}
```

Allowed status values:

- `APPROVED`
- `REJECTED`

Success response:

```json
{
  "ok": true,
  "message": "Student account approved successfully.",
  "student": {
    "id": "...",
    "accountStatus": "APPROVED",
    "reviewedAt": "2026-04-03T...Z",
    "reviewNote": "Verified details"
  }
}
```
