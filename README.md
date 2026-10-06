# 01Blog - Social Blogging Platform for Students

**01Blog** is a social blogging platform where students can share their learning experiences, discoveries, and progress throughout their developer journey. Users can create public profiles (their "block"), publish posts, follow/subscribe to one another, engage in discussions through comments and likes, and report inappropriate content to administrators.

---

## 🚀 Technologies Used

### Backend
- **Java 21** & **Spring Boot 4**
- **Spring Security** (Stateless authentication, Role-based access control `ROLE_USER` vs `ROLE_ADMIN`)
- **JJWT (Java JSON Web Token 0.12.6)** for secure token generation and validation
- **Spring Data JPA & Hibernate** for object-relational mapping
- **PostgreSQL 16** (Relational SQL database)
- **Jakarta Validation** for request validation (DTO constraints)
- **Lombok** for clean and maintainable boilerplate reduction
- **Apache Maven** (with wrapper `./mvnw`)

### Frontend
- **Angular 22** (Standalone components, reactive signals, routing, services)
- **TypeScript 6** & **RxJS**
- **Bootstrap 5 & Bootstrap Icons** for responsive, mobile-first UI/UX
- **Reactive Forms** with client-side real-time validation

### Infrastructure & Tools
- **Docker / Podman & Docker Compose** for containerized PostgreSQL database
- **Git** for version control

---

## 📁 Project Structure

```
01blog/
├── docker-compose.yml              # PostgreSQL container configuration
├── run.sh                          # All-in-one startup script
├── pom.xml                         # Maven dependencies & build configuration
├── src/
│   ├── main/
│   │   ├── java/com/example/blog/
│   │   │   ├── BlogApplication.java        # Main Spring Boot entry point
│   │   │   ├── config/
│   │   │   │   └── SecurityConfig.java     # Spring Security, CORS & PasswordEncoder
│   │   │   ├── controller/
│   │   │   │   ├── AuthController.java     # Register, Login, Me endpoints
│   │   │   │   └── UserController.java     # User profile endpoints
│   │   │   ├── dto/
│   │   │   │   ├── AuthResponse.java       # JWT token and user response
│   │   │   │   ├── ErrorResponse.java      # Structured error payload
│   │   │   │   ├── LoginRequest.java       # Login DTO
│   │   │   │   ├── RegisterRequest.java    # Registration DTO with validation
│   │   │   │   └── UserDto.java            # User profile DTO
│   │   │   ├── entity/
│   │   │   │   ├── Role.java               # ROLE_USER, ROLE_ADMIN
│   │   │   │   └── User.java               # User JPA entity (UserDetails)
│   │   │   ├── exception/
│   │   │   │   ├── BlogApiException.java   # Custom API exception
│   │   │   │   └── GlobalExceptionHandler.java # Centralized exception handling
│   │   │   ├── repository/
│   │   │   │   └── UserRepository.java     # Spring Data JPA UserRepository
│   │   │   ├── security/
│   │   │   │   ├── JwtAuthenticationFilter.java # Bearer JWT request filter
│   │   │   │   └── JwtService.java         # Token generation & verification
│   │   │   └── service/
│   │   │       ├── AuthService.java        # Registration & authentication logic
│   │   │       └── UserService.java        # User profile retrieval
│   │   └── resources/
│   │       └── application.properties      # PostgreSQL, JPA, & JWT configuration
│   └── test/
│       └── java/com/example/blog/
│           ├── AuthControllerTest.java     # Integration tests for registration & login
│           └── BlogApplicationTests.java   # Spring context test
└── frontend/
    ├── package.json                        # Frontend dependencies & scripts
    └── src/
        ├── index.html
        ├── styles.css                      # Global styles and Bootstrap import
        └── app/
            ├── app.ts / app.html           # Main layout with Navbar & RouterOutlet
            ├── app.routes.ts               # Routing (/register, /login)
            ├── app.config.ts               # Router & HttpClient configuration
            ├── components/
            │   ├── navbar/                 # Responsive navigation bar
            │   ├── register/               # User registration form with validation
            │   └── login/                  # User login form
            ├── models/
            │   └── auth.models.ts          # TypeScript interfaces (User, DTOs)
            └── services/
                └── auth.service.ts         # Authentication HTTP service & signals
```

---

## ⚡ Quick Start: Run Everything with One Command

Run the included `run.sh` script to start PostgreSQL, the Spring Boot backend, and the Angular frontend simultaneously:

```bash
./run.sh
```

The script will automatically:
1. Verify system prerequisites (`java`, `node`, `npm`, container runtime).
2. Start the PostgreSQL container on port `5432` and wait until healthy.
3. Start the Spring Boot backend on port `8080`.
4. Start the Angular frontend dev server on port `4200`.

### Service URLs:
- **Frontend App**: [http://localhost:4200](http://localhost:4200)
- **Backend API**: [http://localhost:8080/api](http://localhost:8080/api)
- **PostgreSQL**: `localhost:5432` (database: `blog_db`, user: `postgres`, password: `postgrespassword`)

Press `Ctrl+C` in the terminal to stop all running services cleanly.

---

## 🛠️ Manual Step-by-Step Execution

### 1. Start the Database

Using Docker / Podman Compose:
```bash
docker compose up -d
```
*(or `podman compose up -d`)*

### 2. Start the Backend (Spring Boot)

```bash
# In the root project directory:
./mvnw spring-boot:run
```

The backend starts at `http://localhost:8080`.

### 3. Start the Frontend (Angular)

```bash
cd frontend
npm install
npm start
```

The frontend will be available at `http://localhost:4200`.

---

## 📡 Authentication API Endpoints

### 1. Register User
- **Method**: `POST`
- **Endpoint**: `/api/auth/register`
- **Request Body**:
  ```json
  {
    "username": "student_coder",
    "email": "coder@school.edu",
    "password": "securePassword123",
    "fullName": "Student Coder",
    "bio": "Learning fullstack development with 01Blog!"
  }
  ```
- **Response** (`201 Created`):
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiJ9...",
    "tokenType": "Bearer",
    "id": 1,
    "username": "student_coder",
    "email": "coder@school.edu",
    "fullName": "Student Coder",
    "role": "ROLE_USER",
    "message": "User registered successfully."
  }
  ```

### 2. Login User
- **Method**: `POST`
- **Endpoint**: `/api/auth/login`
- **Request Body**:
  ```json
  {
    "usernameOrEmail": "student_coder",
    "password": "securePassword123"
  }
  ```
- **Response** (`200 OK`):
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiJ9...",
    "tokenType": "Bearer",
    "id": 1,
    "username": "student_coder",
    "email": "coder@school.edu",
    "fullName": "Student Coder",
    "role": "ROLE_USER",
    "message": "Login successful."
  }
  ```

### 3. Current User Profile
- **Method**: `GET`
- **Endpoint**: `/api/auth/me`
- **Header**: `Authorization: Bearer <token>`
- **Response** (`200 OK`):
  ```json
  {
    "id": 1,
    "username": "student_coder",
    "email": "coder@school.edu",
    "fullName": "Student Coder",
    "bio": "Learning fullstack development with 01Blog!",
    "profilePicture": null,
    "role": "ROLE_USER",
    "enabled": true,
    "banned": false,
    "createdAt": "2026-10-06T14:20:00"
  }
  ```

---

## 🧪 Running Tests

### Backend Tests:
```bash
./mvnw test
```
Runs Spring Boot context and `AuthControllerTest` integration tests against PostgreSQL.

### Frontend Tests:
```bash
cd frontend
npm test -- --watch=false
```
Runs Angular component unit tests with Vitest.
