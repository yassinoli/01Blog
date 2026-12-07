package test.dto;

import java.util.UUID;

public record CreateCommentRequest(
  UUID postId,
  String content
) {}