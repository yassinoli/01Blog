package test.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtUtil {

  // Testing only — at least 32 characters. Move this to an env var later.
  private static final String SECRET = "change-this-secret-key-for-01blog-testing-only-123456";
  private static final long EXPIRATION_MS = 24 * 60 * 60 * 1000; // 24 hours

  private SecretKey getKey() {
    return Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
  }

  public String generateToken(UUID userId, String username) {
    return Jwts.builder()
      .subject(userId.toString())
      .claim("username", username)
      .issuedAt(new Date())
      .expiration(new Date(System.currentTimeMillis() + EXPIRATION_MS))
      .signWith(getKey())
      .compact();
  }

  public String extractUserId(String token) {
    return parse(token).getSubject();
  }

  public boolean isValid(String token) {
    try {
      parse(token);
      return true;
    } catch (Exception e) {
      return false;
    }
  }

  private Claims parse(String token) {
    return Jwts.parser()
      .verifyWith(getKey())
      .build()
      .parseSignedClaims(token)
      .getPayload();
  }
}