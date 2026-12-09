package test.dto;

import java.util.UUID;

public record LoginResponse(
  String token,
  UUID id,
  String username,
  String firstName,
  String lastName,
  String email,
  String bio,
  String profileImageUrl,
  String role
) {}
