package test.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import test.dto.UpdateProfileRequest;
import test.dto.profileResponse;
import test.service.UserService;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public List<profileResponse> listOrSearchUsers(@RequestParam(required = false) String q) {
        return userService.searchUsers(q);
    }

    @GetMapping("/{id}")
    public ResponseEntity<profileResponse> getUserById(@PathVariable UUID id) {
        profileResponse user = userService.getUserById(id);
        return ResponseEntity.ok(user);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<profileResponse> updateProfile(
            @PathVariable UUID id,
            @RequestPart("user") String userJson,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @AuthenticationPrincipal String currentUserId,
            Authentication authentication) throws IOException {
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        UpdateProfileRequest request = new ObjectMapper().readValue(userJson, UpdateProfileRequest.class);
        profileResponse updated = userService.updateProfile(id, UUID.fromString(currentUserId), isAdmin, request, image);
        return ResponseEntity.ok(updated);
    }
}
