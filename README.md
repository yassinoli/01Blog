# 01Blog — Student Social Blogging Platform

01Blog is a full-stack social blogging platform where students document their learning journey, share posts with images or videos, subscribe to other students' blocks, engage in discussions, receive real-time notifications, and report inappropriate content for admin moderation.

## Technologies Used

- **Backend**
  - Java 17
  - Spring Boot 4.1.2 (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`)
  - JWT Authentication (`io.jsonwebtoken:jjwt-*` 0.12.6) + BCrypt password hashing
  - Jakarta WebSocket (`tomcat-embed-websocket`) for real-time notifications and comments
  - PostgreSQL (configured in `backend/src/main/resources/application.properties`)
  - Local file storage (`backend/uploads/`) serving images and videos at `/uploads/**`
- **Frontend**
  - Angular 22 (standalone components, reactive signals, route guards, HTTP interceptor)
  - Bootstrap 5 (responsive UI + `[data-bs-theme]` light/dark mode support)
  - Native WebSocket client (`WebSocketService`)

## Features Implemented

- **Authentication & Role-Based Access Control**
  - User registration with optional avatar upload, login via email or username, BCrypt password hashing, JWT tokens with token revocation on logout.
  - Roles: `USER` and `ADMIN`. Banned users are blocked at login and on authenticated requests.
  - Protected routes in both Spring Security (`/api/admin/**` restricted to `ROLE_ADMIN`) and Angular (`authGuard`, `guestGuard`, `adminGuard`).
- **User Block Pages & Subscriptions**
  - Personal block page (`/profile`) with profile editing and full post CRUD (create, edit, delete with image/video upload & previews).
  - Public block pages (`/profile/:id`) with `Posts`, `Media`, and `Likes` tabs, subscribe/unsubscribe button, and user discovery sidebar on `/home`.
- **Posts, Likes & Real-Time Comments**
  - Create/edit/delete posts with title, text, and image or video (`image/*`, `video/*` up to 50 MB) with instant upload previews.
  - Home feed with `Subscribed Feed` and `Explore All` tabs plus infinite scroll pagination.
  - Like/unlike posts and comment with live WebSocket updates.
- **Notifications**
  - Subscribers automatically receive notifications when followed users publish new posts (pushed in real time over WebSocket).
  - Notification bell dropdown in the navbar with unread badge, mark as read/unread per item, and mark all as read.
- **Reporting & Admin Moderation Dashboard**
  - Two-step confirmation modal to report a user or post with a text reason (reports are stored and visible only to admins).
  - Admin Dashboard (`/admin`) to inspect stats, manage reports (`Dismiss`, `Resolve`, `Ban User`, `Hide Post`, `Delete Post`, `Delete User`), ban/unban or promote/demote users, and hide/delete posts.
- **Bonus Features**
  - Real-time notifications and comments via WebSockets (`/ws`)
  - Infinite scroll on feeds
  - Light/Dark mode toggle

## How to Run

### Prerequisites
- Java 17+
- Node.js & npm
- PostgreSQL database configured in `backend/src/main/resources/application.properties`

### 1. Start the Backend (`http://localhost:8080`)
```bash
cd backend
./mvnw spring-boot:run
```
On startup, Hibernate (`ddl-auto=update`) updates the database schema and `DataInitializer` seeds a default admin account if none exists:
- **Username:** `admin` (or email `admin@01blog.com`)
- **Password:** `Admin@1234`

### 2. Start the Frontend (`http://localhost:4200`)
```bash
cd frontend
npm install
npm start
```

### Or run both with `make`
```bash
make install
make run
```

## Running Tests

- **Backend unit tests:**
  ```bash
  cd backend
  ./mvnw test -Dtest=ServiceUnitTests
  ```
- **Frontend unit tests & build:**
  ```bash
  cd frontend
  npx ng test --watch=false
  npx ng build
  ```
