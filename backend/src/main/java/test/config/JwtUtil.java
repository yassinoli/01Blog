package test.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class JwtUtil {

  private static final long EXPIRATION_MS = 24 * 60 * 60 * 1000;
  private final ConcurrentHashMap<String, Instant> revokedTokens = new ConcurrentHashMap<>();

  @Value("${jwt.secret:}")
  private String secret;

  private SecretKey getKey() {
    if (secret == null || secret.length() < 32) {
      throw new IllegalStateException("JWT_SECRET must contain at least 32 characters");
    }
    return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
  }

  public String generateToken(UUID userId, String username, String role) {
    return Jwts.builder()
      .subject(userId.toString())
      .claim("username", username)
      .claim("role", role != null ? role : "USER")
      .issuedAt(new Date())
      .expiration(new Date(System.currentTimeMillis() + EXPIRATION_MS))
      .signWith(getKey())
      .compact();
  }

  public String extractUserId(String token) {
    return parse(token).getSubject();
  }

  public String extractRole(String token) {
    Object role = parse(token).get("role");
    return role != null ? role.toString() : "USER";
  }

  public boolean isValid(String token) {
    try {
      parse(token);
      Instant revokedUntil = revokedTokens.get(token);
      if (revokedUntil == null) return true;
      if (Instant.now().isBefore(revokedUntil)) return false;
      revokedTokens.remove(token, revokedUntil);
      return true;
    } catch (Exception e) {
      return false;
    }
  }

  public void revokeToken(String token) {
    Claims claims = parse(token);
    revokedTokens.put(token, claims.getExpiration().toInstant());
  }

  private Claims parse(String token) {
    return Jwts.parser()
      .verifyWith(getKey())
      .build()
      .parseSignedClaims(token)
      .getPayload();
  }
}
