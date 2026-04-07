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

## 4) Contact Us (Public)

- Method: `POST`
- Endpoint: `/api/web/v1/contact` (alias: `/api/web/v1/contact-us`)
- Content-Type: `application/json`

Request body:

```json
{
  "email": "visitor@example.com",
  "subject": "Volunteer opportunity",
  "message": "I want to volunteer for weekend mentoring sessions."
}
```

Validation:

- `email` must be a valid email format
- `subject` length: 3 to 120 characters
- `message` length: 10 to 2000 characters

Success response:

```json
{
  "ok": true,
  "message": "Your request has been sent successfully. Our team will get back to you soon."
}
```

## 5) Student Profile (Authenticated)

### 5.1 Get Profile

- Method: `GET`
- Endpoint: `/api/web/v1/auth/profile`
- Header: `Authorization: Bearer <student-access-token>` (or `student_auth_session` cookie)

Success response:

```json
{
  "ok": true,
  "student": {
    "id": "...",
    "profileImageUrl": "...",
    "firstName": "Riya",
    "lastName": "Sharma",
    "grade": "11",
    "email": "student@gullakguru.com",
    "phone": "+919876543210",
    "address": "Lane 4, Aundh",
    "gender": "female",
    "city": "Pune",
    "state": "Maharashtra",
    "accountStatus": "APPROVED",
    "lifecycleStatus": "ACTIVE",
    "reviewedAt": null,
    "reviewNote": ""
  },
  "message": "Profile loaded successfully."
}
```

### 5.2 Edit Profile (FormData)

- Method: `POST`
- Endpoint: `/api/web/v1/auth/edit-profile`
- Content-Type: `multipart/form-data`
- Header: `Authorization: Bearer <student-access-token>` (or `student_auth_session` cookie)

FormData fields:

- `firstName` (required)
- `lastName` (required)
- `email` (required)
- `phone` (required)
- `grade` (required)
- `address` (required)
- `gender` (required, one of: `male`, `female`, `other`, `prefer_not_to_say`)
- `city` (required)
- `state` (required)
- `profileImage` or `image` (optional file; JPG/PNG/WEBP; max 2MB)

Success response:

```json
{
  "ok": true,
  "student": {
    "id": "...",
    "profileImageUrl": "...",
    "firstName": "Riya",
    "lastName": "Sharma",
    "grade": "11",
    "email": "student@gullakguru.com",
    "phone": "+919876543210",
    "address": "Lane 4, Aundh",
    "gender": "female",
    "city": "Pune",
    "state": "Maharashtra",
    "accountStatus": "APPROVED",
    "lifecycleStatus": "ACTIVE",
    "reviewedAt": null,
    "reviewNote": ""
  },
  "message": "Profile updated successfully."
}
```

## 6) Change Password (Authenticated)

- Method: `POST`
- Endpoint: `/api/web/v1/auth/change-password`
- Content-Type: `application/json`
- Header: `Authorization: Bearer <student-access-token>` (or `student_auth_session` cookie)

Request body:

```json
{
  "currentPassword": "Old@123",
  "password": "NewPass@123",
  "password_confirmation": "NewPass@123"
}
```

Success response:

```json
{
  "ok": true,
  "message": "Password changed successfully."
}
```

## 7) Contact Us (Authenticated Student)

- Method: `POST`
- Endpoint: `/api/web/v1/auth/contact-us`
- Content-Type: `application/json` or `multipart/form-data`
- Header: `Authorization: Bearer <student-access-token>` (or `student_auth_session` cookie)

Request fields:

```json
{
  "email": "student@gullakguru.com",
  "priority": "TECHNICAL_AND_ACCOUNT_HELP",
  "subject": "Need help with quiz progress",
  "message": "My progress chart is not updating after completing quizzes."
}
```

Notes:

- This endpoint is for logged-in students only.
- `email` must match the authenticated student's registered email.
- `priority` currently supports only `TECHNICAL_AND_ACCOUNT_HELP`.
- Optional attachments are supported via `multipart/form-data` keys: `attachments` (multiple), `images` (multiple), or `image` (single). Only JPG/PNG/WEBP, max 2MB each, max 5 files.
- This stores records in DB for admin-side report listing.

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
