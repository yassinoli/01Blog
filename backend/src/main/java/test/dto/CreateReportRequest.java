package test.dto;

import java.util.UUID;

public record CreateReportRequest(
  UUID reportedUserId,
  UUID reportedPostId,
  String reason
) {}
