package test.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import test.dto.NotificationResponse;
import test.entity.Follow;
import test.entity.Notification;
import test.entity.Post;
import test.entity.Users;
import test.repository.FollowRepository;
import test.repository.NotificationRepository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final FollowRepository followRepository;
    private final WebSocketService webSocketService;

    public void notifyFollowersOnNewPost(Users author, Post post) {
        List<Follow> followers = followRepository.findByFollowingId(author.getId());
        String msg = "@" + author.getUsername() + " published a new post: " + post.getTitle();

        for (Follow follow : followers) {
            Users recipient = follow.getFollower();
            if (recipient.isBanned() || recipient.getId().equals(author.getId())) {
                continue;
            }
            Notification notification = notificationRepository.save(
                    new Notification(recipient, author, post, "NEW_POST", msg)
            );
            webSocketService.sendToUser(recipient.getId(), "NOTIFICATION", toWsMap(notification));
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotificationsForUser(UUID userId) {
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByRecipientIdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationResponse setReadStatus(UUID notificationId, UUID userId, boolean read) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!notification.getRecipient().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        notification.setRead(read);
        return toResponse(notificationRepository.save(notification));
    }

    @Transactional
    public void markAllAsRead(UUID userId) {
        notificationRepository.markAllAsRead(userId);
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getActor().getId(),
                n.getActor().getUsername(),
                n.getActor().getProfileImageUrl(),
                n.getPost() != null ? n.getPost().getId() : null,
                n.getPost() != null ? n.getPost().getTitle() : null,
                n.getType(),
                n.getMessage(),
                n.isRead(),
                n.getCreatedAt()
        );
    }

    private Map<String, Object> toWsMap(Notification n) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", n.getId().toString());
        map.put("actorId", n.getActor().getId().toString());
        map.put("actorUsername", n.getActor().getUsername());
        map.put("actorProfileImageUrl", n.getActor().getProfileImageUrl());
        map.put("postId", n.getPost() != null ? n.getPost().getId().toString() : null);
        map.put("postTitle", n.getPost() != null ? n.getPost().getTitle() : null);
        map.put("type", n.getType());
        map.put("message", n.getMessage());
        map.put("isRead", n.isRead());
        map.put("createdAt", n.getCreatedAt().toString());
        return map;
    }
}
