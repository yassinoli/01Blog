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

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final FollowRepository followRepository;

    public void notifyFollowersOnNewPost(Users author, Post post) {
        List<Follow> followers = followRepository.findByFollowingId(author.getId());
        String msg = "@" + author.getUsername() + " published a new post: " + post.getTitle();

        for (Follow follow : followers) {
            Users recipient = follow.getFollower();
            if (recipient.isBanned() || recipient.getId().equals(author.getId())) {
                continue;
            }
            notificationRepository.save(new Notification(recipient, author, post, "NEW_POST", msg));
        }
    }

    public void notifyPostLiked(Users actor, Post post) {
        Users recipient = post.getAuthor();
        if (recipient.isBanned() || recipient.getId().equals(actor.getId())) {
            return;
        }
        String message = "@" + actor.getUsername() + " liked your post: " + post.getTitle();
        notificationRepository.save(new Notification(recipient, actor, post, "LIKE", message));
    }

    public void notifyPostCommented(Users actor, Post post) {
        Users recipient = post.getAuthor();
        if (recipient.isBanned() || recipient.getId().equals(actor.getId())) {
            return;
        }
        String message = "@" + actor.getUsername() + " commented on your post: " + post.getTitle();
        notificationRepository.save(new Notification(recipient, actor, post, "COMMENT", message));
    }

    public void notifyFollowed(Users actor, Users recipient) {
        if (recipient.isBanned() || recipient.getId().equals(actor.getId())) {
            return;
        }
        String message = "@" + actor.getUsername() + " subscribed to you";
        notificationRepository.save(new Notification(recipient, actor, null, "FOLLOW", message));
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

}
