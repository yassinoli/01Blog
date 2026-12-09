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

  private static final String DEFAULT_SECRET = "change-this-secret-key-for-01blog-testing-only-123456";
  private static final long EXPIRATION_MS = 24 * 60 * 60 * 1000;
  private final ConcurrentHashMap<String, Instant> revokedTokens = new ConcurrentHashMap<>();

  @Value("${jwt.secret:" + DEFAULT_SECRET + "}")
  private String secret;

  private SecretKey getKey() {
    String keyStr = (secret != null && secret.length() >= 32) ? secret : DEFAULT_SECRET;
    return Keys.hmacShaKeyFor(keyStr.getBytes(StandardCharsets.UTF_8));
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
