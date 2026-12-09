package test.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.websocket.Session;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Service
public class WebSocketService {

    private final ConcurrentHashMap<UUID, Set<Session>> userSessions = new ConcurrentHashMap<>();
    private final Set<Session> allSessions = new CopyOnWriteArraySet<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public void registerSession(UUID userId, Session session) {
        allSessions.add(session);
        userSessions.computeIfAbsent(userId, k -> new CopyOnWriteArraySet<>()).add(session);
    }

    public void unregisterSession(UUID userId, Session session) {
        allSessions.remove(session);
        if (userId != null) {
            Set<Session> sessions = userSessions.get(userId);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) {
                    userSessions.remove(userId);
                }
            }
        }
    }

    public void sendToUser(UUID userId, String type, Object payload) {
        Set<Session> sessions = userSessions.get(userId);
        if (sessions == null || sessions.isEmpty()) {
            return;
        }
        String json = toJson(Map.of("type", type, "data", payload));
        if (json == null) return;
        for (Session session : sessions) {
            if (session.isOpen()) {
                session.getAsyncRemote().sendText(json);
            }
        }
    }

    public void broadcast(String type, Object payload) {
        if (allSessions.isEmpty()) {
            return;
        }
        String json = toJson(Map.of("type", type, "data", payload));
        if (json == null) return;
        for (Session session : allSessions) {
            if (session.isOpen()) {
                session.getAsyncRemote().sendText(json);
            }
        }
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return null;
        }
    }
}
