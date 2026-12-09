package test.dto;

import java.time.Instant;
import java.util.UUID;

public record NotificationResponse(
  UUID id,
  UUID actorId,
  String actorUsername,
  String actorProfileImageUrl,
  UUID postId,
  String postTitle,
  String type,
  String message,
  boolean isRead,
  Instant createdAt
) {}
