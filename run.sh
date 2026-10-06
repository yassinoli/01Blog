#!/usr/bin/env bash

# ==============================================================================
# 01Blog - All-in-One Startup Script
# Starts:
#   1. PostgreSQL Database (via Docker Compose / Podman)
#   2. Spring Boot Backend (Port 8080)
#   3. Angular Frontend (Port 4200)
# ==============================================================================

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

# Colors for terminal output
BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}======================================================${NC}"
echo -e "${BLUE}           Starting 01Blog Application                ${NC}"
echo -e "${BLUE}======================================================${NC}"

# Cleanup handler for graceful shutdown
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping 01Blog services...${NC}"
    if [ -n "$FRONTEND_PID" ] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
        echo "Stopping frontend (PID: $FRONTEND_PID)..."
        kill "$FRONTEND_PID" 2>/dev/null || true
    fi
    if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
        echo "Stopping backend (PID: $BACKEND_PID)..."
        kill "$BACKEND_PID" 2>/dev/null || true
    fi
    echo -e "${GREEN}Services stopped cleanly.${NC}"
    exit 0
}

trap cleanup INT TERM EXIT

# ------------------------------------------------------------------------------
# 1. Check prerequisites
# ------------------------------------------------------------------------------
echo -e "\n${YELLOW}[1/4] Checking prerequisites...${NC}"

if ! command -v java >/dev/null 2>&1; then
    echo -e "${RED}Error: Java is not installed or not in PATH.${NC}"
    exit 1
fi

if ! command -v node >/dev/null 2>&1; then
    echo -e "${RED}Error: Node.js is not installed or not in PATH.${NC}"
    exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
    echo -e "${RED}Error: npm is not installed or not in PATH.${NC}"
    exit 1
fi

# Detect docker or podman
CONTAINER_CMD=""
if command -v docker >/dev/null 2>&1; then
    CONTAINER_CMD="docker"
elif command -v podman >/dev/null 2>&1; then
    CONTAINER_CMD="podman"
else
    echo -e "${RED}Warning: Neither docker nor podman found. Ensure PostgreSQL is running locally on port 5432.${NC}"
fi

echo -e "${GREEN}Prerequisites verified.${NC}"

# ------------------------------------------------------------------------------
# 2. Start PostgreSQL Database
# ------------------------------------------------------------------------------
echo -e "\n${YELLOW}[2/4] Starting PostgreSQL Database...${NC}"

if [ -n "$CONTAINER_CMD" ]; then
    if $CONTAINER_CMD compose version >/dev/null 2>&1; then
        $CONTAINER_CMD compose up -d
    elif command -v docker-compose >/dev/null 2>&1; then
        docker-compose up -d
    elif command -v podman-compose >/dev/null 2>&1; then
        podman-compose up -d
    else
        echo "Running postgres container directly..."
        $CONTAINER_CMD run -d --name blog_postgres -p 5432:5432 \
            -e POSTGRES_DB=blog_db \
            -e POSTGRES_USER=postgres \
            -e POSTGRES_PASSWORD=postgrespassword \
            postgres:16-alpine 2>/dev/null || true
    fi

    echo "Waiting for PostgreSQL to be ready..."
    MAX_ATTEMPTS=30
    ATTEMPT=0
    until $CONTAINER_CMD exec blog_postgres pg_isready -U postgres -d blog_db >/dev/null 2>&1 || [ $ATTEMPT -eq $MAX_ATTEMPTS ]; do
        ATTEMPT=$((ATTEMPT + 1))
        sleep 1
    done

    if [ $ATTEMPT -eq $MAX_ATTEMPTS ]; then
        echo -e "${RED}PostgreSQL did not become ready in time.${NC}"
        exit 1
    fi
    echo -e "${GREEN}PostgreSQL is ready and accepting connections on port 5432.${NC}"
else
    echo "Assuming external PostgreSQL is running on port 5432..."
fi

# ------------------------------------------------------------------------------
# 3. Start Spring Boot Backend
# ------------------------------------------------------------------------------
echo -e "\n${YELLOW}[3/4] Starting Spring Boot Backend (Port 8080)...${NC}"
cd "$BACKEND_DIR"

# Check if ./mvnw is present
if [ ! -f "./mvnw" ]; then
    echo -e "${RED}Error: Maven wrapper ./mvnw not found in $BACKEND_DIR${NC}"
    exit 1
fi

chmod +x ./mvnw

./mvnw spring-boot:run &
BACKEND_PID=$!
echo "Backend started with PID: $BACKEND_PID"

echo "Waiting for backend API to become available on port 8080..."
BACKEND_READY=0
for i in {1..60}; do
    if curl -s http://localhost:8080/api/auth/me >/dev/null 2>&1 || curl -s http://localhost:8080 >/dev/null 2>&1; then
        BACKEND_READY=1
        break
    fi
    sleep 1
done

if [ $BACKEND_READY -eq 1 ]; then
    echo -e "${GREEN}Backend is running successfully at http://localhost:8080${NC}"
else
    echo -e "${YELLOW}Backend is still initializing. Continuing to frontend...${NC}"
fi

# ------------------------------------------------------------------------------
# 4. Start Angular Frontend
# ------------------------------------------------------------------------------
echo -e "\n${YELLOW}[4/4] Starting Angular Frontend (Port 4200)...${NC}"
cd "$FRONTEND_DIR"

# Install node dependencies if node_modules is missing
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi

echo -e "\n${GREEN}======================================================${NC}"
echo -e "${GREEN}           01Blog is running successfully!            ${NC}"
echo -e "${GREEN}======================================================${NC}"
echo -e "  Frontend URL:     ${BLUE}http://localhost:4200${NC}"
echo -e "  Backend API URL:  ${BLUE}http://localhost:8080/api${NC}"
echo -e "  PostgreSQL DB:    ${BLUE}localhost:5432 (blog_db)${NC}"
echo -e "  Press ${YELLOW}Ctrl+C${NC} to shut down all services."
echo -e "${GREEN}======================================================${NC}\n"

# Run Angular in foreground
npm start -- --host 0.0.0.0
