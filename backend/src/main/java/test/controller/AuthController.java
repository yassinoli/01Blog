package test.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import jakarta.validation.Valid;
import test.entity.Users;
import test.service.AuthService;
import test.dto.LoginRequest;
import test.dto.LoginResponse;
import test.dto.RegisterRequest;
import test.globalError.BlogApiException;

import java.io.IOException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping(value = "/register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> register(
            @RequestPart("user") String userJson,
            @RequestPart(value = "image", required = false) MultipartFile image) {
        try {
            RegisterRequest request = new ObjectMapper().readValue(userJson, RegisterRequest.class);
            Users saved = authService.register(request, image);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (JsonProcessingException ex) {
            throw new BlogApiException(HttpStatus.BAD_REQUEST, "Invalid user JSON");
        } catch (IllegalArgumentException ex) {
            throw new BlogApiException(HttpStatus.CONFLICT, ex.getMessage());
        } catch (IOException ex) {
            throw new BlogApiException(HttpStatus.BAD_REQUEST, "Failed to save image");
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            LoginResponse user = authService.login(request);
            return ResponseEntity.ok(user);
        } catch (IllegalArgumentException ex) {
            throw new BlogApiException(HttpStatus.UNAUTHORIZED, ex.getMessage());
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader("Authorization") String authorization) {
        String token = authorization.substring("Bearer ".length());
        authService.logout(token);
        return ResponseEntity.noContent().build();
    }
}
