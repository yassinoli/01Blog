package test.service;

import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import test.config.JwtUtil;
import test.dto.LoginRequest;
import test.dto.LoginResponse;
import test.dto.RegisterRequest;
import test.entity.Users;
import test.repository.UserRepository;

import java.io.IOException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageService fileStorageService;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
            FileStorageService fileStorageService, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.fileStorageService = fileStorageService;
        this.jwtUtil = jwtUtil;
    }

    public Users register(RegisterRequest request, MultipartFile image) throws IOException {
        if (request.firstName() == null || request.firstName().isBlank()
                || request.lastName() == null || request.lastName().isBlank()
                || request.username() == null || request.username().isBlank()
                || request.email() == null || request.email().isBlank()) {
            throw new IllegalArgumentException("All required fields must be provided");
        }
        if (request.password() == null || request.password().length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters");
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        String normalizedUsername = request.username().trim();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("Email already exists");
        }

        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new IllegalArgumentException("Username already exists");
        }

        Users user = new Users();
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setUsername(normalizedUsername);
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setBio(request.bio() != null ? request.bio().trim() : "");
        user.setRole("USER");
        user.setBanned(false);

        if (image != null && !image.isEmpty()) {
            user.setProfileImageUrl(fileStorageService.store(image));
        }

        return userRepository.save(user);
    }

    public LoginResponse login(LoginRequest request) {
        String identifier = request.identifier().trim();

        Users user;
        if (identifier.contains("@")) {
            user = userRepository.findByEmail(identifier.toLowerCase())
                    .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));
        } else {
            user = userRepository.findByUsername(identifier)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));
        }

        if (request.password() == null || !passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        if (user.isBanned()) {
            throw new LockedException("Your account has been banned. Please contact administration.");
        }

        String role = user.getRole() != null ? user.getRole().toUpperCase() : "USER";
        String token = jwtUtil.generateToken(user.getId(), user.getUsername(), role);
        return new LoginResponse(
                token,
                user.getId(),
                user.getUsername(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getBio(),
                user.getProfileImageUrl(),
                role);
    }

    public void logout(String token) {
        jwtUtil.revokeToken(token);
    }
}
