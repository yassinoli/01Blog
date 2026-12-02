package test.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import test.service.UserService;
import test.dto.profileResponse;

import java.util.UUID;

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
}