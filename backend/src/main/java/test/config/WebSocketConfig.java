package test.config;

import jakarta.websocket.DeploymentException;
import jakarta.websocket.server.ServerContainer;
import org.springframework.boot.web.servlet.ServletContextInitializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import test.repository.UserRepository;
import test.service.WebSocketService;

@Configuration
public class WebSocketConfig {

    @Bean
    public ServletContextInitializer webSocketInitializer(
            JwtUtil jwtUtil,
            UserRepository userRepository,
            WebSocketService webSocketService) {
        return servletContext -> {
            BlogWebSocketEndpoint.init(jwtUtil, userRepository, webSocketService);
            ServerContainer container = (ServerContainer) servletContext
                    .getAttribute("jakarta.websocket.server.ServerContainer");
            if (container != null) {
                try {
                    container.addEndpoint(BlogWebSocketEndpoint.class);
                } catch (DeploymentException e) {
                    throw new IllegalStateException("Failed to register WebSocket endpoint", e);
                }
            }
        };
    }
}
