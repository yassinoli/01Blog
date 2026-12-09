package test.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import test.dto.NotificationResponse;
import test.service.NotificationService;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public List<NotificationResponse> getNotifications(@AuthenticationPrincipal String userId) {
        return notificationService.getNotificationsForUser(UUID.fromString(userId));
    }

    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount(@AuthenticationPrincipal String userId) {
        return Map.of("count", notificationService.getUnreadCount(UUID.fromString(userId)));
    }

    @PatchMapping("/{id}/read")
    public NotificationResponse markAsRead(@PathVariable UUID id, @AuthenticationPrincipal String userId) {
        return notificationService.setReadStatus(id, UUID.fromString(userId), true);
    }

    @PatchMapping("/{id}/unread")
    public NotificationResponse markAsUnread(@PathVariable UUID id, @AuthenticationPrincipal String userId) {
        return notificationService.setReadStatus(id, UUID.fromString(userId), false);
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(@AuthenticationPrincipal String userId) {
        notificationService.markAllAsRead(UUID.fromString(userId));
        return ResponseEntity.noContent().build();
    }
}
