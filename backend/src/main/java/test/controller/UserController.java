package test.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import test.service.UserService;
import test.dto.UpdateProfileRequest;
import test.dto.profileResponse;

import java.io.IOException;
import java.util.UUID;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.MediaType;



@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/{id}")
    public ResponseEntity<profileResponse> getUserById(@PathVariable UUID id) {
        profileResponse user = userService.getUserById(id);
        return ResponseEntity.ok(user);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<profileResponse> updateProfile(
            @PathVariable UUID id,
            @RequestPart("user") String userJson,
            @RequestPart(value = "image", required = false) MultipartFile image) throws IOException {
        UpdateProfileRequest request = new ObjectMapper().readValue(userJson, UpdateProfileRequest.class);
        profileResponse updated = userService.updateProfile(id, request, image);
        return ResponseEntity.ok(updated);
    }
}