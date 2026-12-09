package test.dto;

public record AdminStatsResponse(
  long totalUsers,
  long bannedUsers,
  long totalPosts,
  long hiddenPosts,
  long pendingReports,
  long totalReports
) {}
