BACKEND_DIR=backend
FRONTEND_DIR=frontend

.PHONY: backend frontend run install clean

backend:
	cd $(BACKEND_DIR) && ./mvnw spring-boot:run

frontend:
	cd $(FRONTEND_DIR) && npm start

run:
	@echo "Starting Spring Boot and Angular..."
	(cd $(BACKEND_DIR) && ./mvnw spring-boot:run) & \
	(cd $(FRONTEND_DIR) && npm start)

install:
	cd $(FRONTEND_DIR) && npm install

clean:
	cd $(BACKEND_DIR) && ./mvnw clean
	rm -rf $(FRONTEND_DIR)/node_modules