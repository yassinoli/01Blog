package test.dto;

import java.time.Instant;
import java.util.UUID;

public record PostResponse(
  UUID id,
  String title,
  String content,
  String imageUrl,
  String mediaType,
  boolean hidden,
  Instant createdAt,
  UUID authorId,
  String authorUsername,
  String authorFirstName,
  String authorLastName,
  String authorProfileImageUrl,
  long likesCount,
  long commentsCount,
  boolean likedByMe
) {}
