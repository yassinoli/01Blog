package test.dto;

import java.time.Instant;
import java.util.UUID;

public record ReportResponse(
  UUID id,
  UUID reporterId,
  String reporterUsername,
  UUID reportedUserId,
  String reportedUsername,
  boolean reportedUserBanned,
  UUID reportedPostId,
  String reportedPostTitle,
  boolean reportedPostHidden,
  String reason,
  String status,
  String adminNote,
  Instant createdAt,
  Instant resolvedAt
) {}
