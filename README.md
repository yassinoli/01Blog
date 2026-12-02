# Fullstack Project — backend + frontend

Merged from `test.zip` (Spring Boot) and `angular.zip` (Angular).
Folder renamed: `test` → `backend`, `angular` / `my-angular-app` → `frontend`.
The Java package is still `test` — only the folder was renamed, so no Java imports changed.

```
fullstack-project/
  backend/    Spring Boot 4.1.2, Java 17, PostgreSQL (Neon)
  frontend/   Angular 22, standalone components
```

## How to run

### Backend — http://localhost:8080
```bash
cd backend
./mvnw spring-boot:run
```
Needs Java 17 and the PostgreSQL database in `backend/src/main/resources/application.properties`.
On first run Hibernate (`ddl-auto=update`) adds the `profileImageUrl` column.

### Frontend — http://localhost:4200
```bash
cd frontend
npm install
npm start
# or: ng serve
```
`provideHttpClient()` is already in `frontend/src/app/app.config.ts`.
Backend CORS already allows all origins, so no extra CORS setup is needed.

## Register — all fields checked

POST `http://localhost:8080/api/auth/register` — multipart/form-data

| Field | Where |
|---|---|
| firstName | `RegisterRequest.firstName` / register form |
| lastName | `RegisterRequest.lastName` / register form |
| username | `RegisterRequest.username` / register form, unique — checked in `AuthService` |
| email | `RegisterRequest.email` / register form, unique — checked in `AuthService` |
| password | `RegisterRequest.password`, min 8 chars, BCrypt-hashed |
| bio | `RegisterRequest.bio`, optional, max 500 chars |
| image | optional file part `image`, max 5 MB, images only. Saved to `backend/uploads/`, URL returned as `profileImageUrl` like `/uploads/<uuid>.png`, served at `http://localhost:8080/uploads/<file>` |

Frontend sends it as FormData with a Blob — this is required:
```ts
formData.append('user', new Blob([JSON.stringify(data)], { type: 'application/json' }));
if (file) formData.append('image', file);
// Do NOT set Content-Type manually
```
A plain string for `user` gives the backend 500 `Content-Type 'application/octet-stream' is not supported`.
The backend accepts the `user` part as a String and parses it with `ObjectMapper`, so Postman works with just Text + File too. No extra dependency — `ObjectMapper` comes with `spring-boot-starter-web`.

Register page also shows a preview (`URL.createObjectURL`) and an error message on 409 (email/username already exists) or 400.

## Login — email OR username

POST `http://localhost:8080/api/auth/login` — JSON
```json
{ "identifier": "yassin@test.com", "password": "password123" }
```
or
```json
{ "identifier": "yassin", "password": "password123" }
```

Backend: `LoginRequest` is now `{ identifier, password }` (was email-only).
`AuthService.login` uses `findByEmail` if the identifier contains `@`, otherwise `findByUsername`.
Frontend login form has one field "Email or username" and sends `{ identifier, password }`.

On success the backend returns the user (no JWT yet — `JwtTokenFilter` is commented out).
The frontend saves `auth_token` (user id) and `currentUser` in localStorage and goes to `/home` (guarded by `authGuard`). Login used to go to `/dashboard`, which did not exist — fixed to `/home`.

## What was fixed while merging

Backend:
- `Users` + `profileResponse` + `UserService`: added `profileImageUrl`
- New `FileStorageService` (image validation, UUID filename, `uploads/`) and `WebConfig` (`/uploads/**`)
- `AuthController.register`: multipart, `user` as String + `ObjectMapper`, optional `image`
- `AuthService.register`: checks email AND username uniqueness, saves image URL
- `LoginRequest` / `AuthService.login` / `UserRepository`: login with email or username
- `SecurityConfig`: `/uploads/**` permitted; `application.properties`: 5 MB multipart limits

Frontend:
- `app.config.ts`: added `provideHttpClient()` (was missing — HttpClient would fail)
- `services/auth.service.ts`: was empty — now has `registerWithImage` (FormData + Blob) and `login`
- `register.service.ts` + `register.pages.ts/html`: FormData + Blob, image file input + preview, error message, password minlength 8 to match backend
- `login.service.ts` + `login.pages.ts/html`: `identifier` instead of email-only, error message, navigate to `/home`
- `app.routes.ts`: added `/home` (guarded), login no longer goes to missing `/dashboard`

## Quick test

Register in the frontend at http://localhost:4200/register, then log in at http://localhost:4200/login with the same email or username.
Or with curl:
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -F 'user={"username":"yassin","firstName":"Yassin","lastName":"Elhamdi","email":"yassin@test.com","password":"password123","bio":"hello"};type=application/json' \
  -F 'image=@"/path/to/photo.png";type=image/png'
```
Use a new email each test — an existing email/username returns 409.
