package test.dto;

public record UpdatePostRequest(
  String title,
  String content,
  Boolean removeMedia
) {}
