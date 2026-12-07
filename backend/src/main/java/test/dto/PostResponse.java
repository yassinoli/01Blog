package test.dto;

import java.time.Instant;
import java.util.UUID;

public record PostResponse(
  UUID id,
  String title,
  String content,
  String imageUrl,
  Instant createdAt,
  UUID authorId,
  String authorUsername,
  String authorProfileImageUrl
) {}