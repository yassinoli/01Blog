package test.dto;

import java.util.UUID;

public record CreatePostRequest(
  UUID authorId,
  String content,
  String title
) {}