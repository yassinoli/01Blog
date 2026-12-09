package test.config;

import jakarta.websocket.CloseReason;
import jakarta.websocket.OnClose;
import jakarta.websocket.OnError;
import jakarta.websocket.OnOpen;
import jakarta.websocket.Session;
import jakarta.websocket.server.ServerEndpoint;
import test.entity.Users;
import test.repository.UserRepository;
import test.service.WebSocketService;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@ServerEndpoint("/ws")
public class BlogWebSocketEndpoint {

    private static JwtUtil jwtUtil;
    private static UserRepository userRepository;
    private static WebSocketService webSocketService;

    private UUID connectedUserId;

    public static void init(JwtUtil jwt, UserRepository repo, WebSocketService wsService) {
        jwtUtil = jwt;
        userRepository = repo;
        webSocketService = wsService;
    }

    @OnOpen
    public void onOpen(Session session) {
        if (jwtUtil == null || userRepository == null || webSocketService == null) {
            close(session, "Server initializing");
            return;
        }
        List<String> tokens = session.getRequestParameterMap().get("token");
        String token = (tokens != null && !tokens.isEmpty()) ? tokens.get(0) : null;
        if (token == null || !jwtUtil.isValid(token)) {
            close(session, "Unauthorized");
            return;
        }
        try {
            UUID userId = UUID.fromString(jwtUtil.extractUserId(token));
            Optional<Users> userOpt = userRepository.findById(userId);
            if (userOpt.isEmpty() || userOpt.get().isBanned()) {
                close(session, "Forbidden");
                return;
            }
            this.connectedUserId = userId;
            webSocketService.registerSession(userId, session);
        } catch (IllegalArgumentException e) {
            close(session, "Invalid token");
        }
    }

    @OnClose
    public void onClose(Session session) {
        if (webSocketService != null) {
            webSocketService.unregisterSession(connectedUserId, session);
        }
    }

    @OnError
    public void onError(Session session, Throwable error) {
        if (webSocketService != null) {
            webSocketService.unregisterSession(connectedUserId, session);
        }
    }

    private void close(Session session, String reason) {
        try {
            session.close(new CloseReason(CloseReason.CloseCodes.VIOLATED_POLICY, reason));
        } catch (IOException ignored) {
        }
    }
}
