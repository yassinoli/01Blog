package test.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import test.entity.Users;
import test.repository.UserRepository;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class JwtTokenFilter extends OncePerRequestFilter {

  private final JwtUtil jwtUtil;
  private final UserRepository userRepository;

  public JwtTokenFilter(JwtUtil jwtUtil, UserRepository userRepository) {
    this.jwtUtil = jwtUtil;
    this.userRepository = userRepository;
  }

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {

    String header = request.getHeader("Authorization");

    if (header != null && header.startsWith("Bearer ")) {
      String token = header.substring(7);
      if (jwtUtil.isValid(token)) {
        try {
          UUID userId = UUID.fromString(jwtUtil.extractUserId(token));
          Optional<Users> userOpt = userRepository.findById(userId);
          if (userOpt.isPresent()) {
            Users user = userOpt.get();
            if (user.isBanned()) {
              response.setStatus(HttpServletResponse.SC_FORBIDDEN);
              response.setContentType(MediaType.APPLICATION_JSON_VALUE);
              response.getWriter().write("{\"status\":403,\"error\":\"Forbidden\",\"message\":\"Your account has been banned.\"}");
              return;
            }
            String role = user.getRole() != null ? user.getRole().toUpperCase() : "USER";
            UsernamePasswordAuthenticationToken auth =
              new UsernamePasswordAuthenticationToken(
                userId.toString(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
              );
            SecurityContextHolder.getContext().setAuthentication(auth);
          }
        } catch (IllegalArgumentException ignored) {
        }
      }
    }

    chain.doFilter(request, response);
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    String path = request.getServletPath();
    return path.equals("/api/auth/login")
        || path.equals("/api/auth/register")
        || path.startsWith("/uploads/")
        || path.startsWith("/ws");
  }
}
