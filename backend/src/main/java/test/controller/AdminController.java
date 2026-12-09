package test.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import test.dto.*;
import test.service.AdminService;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/stats")
    public AdminStatsResponse getStats() {
        return adminService.getStats();
    }

    @GetMapping("/users")
    public List<profileResponse> getAllUsers() {
        return adminService.getAllUsers();
    }

    @PatchMapping("/users/{id}/ban")
    public profileResponse setUserBan(
            @PathVariable UUID id,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal String adminId) {
        boolean banned = Boolean.TRUE.equals(body.get("banned"));
        return adminService.setUserBan(id, UUID.fromString(adminId), banned);
    }

    @PatchMapping("/users/{id}/role")
    public profileResponse setUserRole(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal String adminId) {
        return adminService.setUserRole(id, UUID.fromString(adminId), body.get("role"));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable UUID id, @AuthenticationPrincipal String adminId) {
        adminService.deleteUser(id, UUID.fromString(adminId));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/posts")
    public List<PostResponse> getAllPosts(@AuthenticationPrincipal String adminId) {
        return adminService.getAllPosts(UUID.fromString(adminId));
    }

    @PatchMapping("/posts/{id}/hide")
    public PostResponse setPostHidden(
            @PathVariable UUID id,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal String adminId) {
        boolean hidden = Boolean.TRUE.equals(body.get("hidden"));
        return adminService.setPostHidden(id, UUID.fromString(adminId), hidden);
    }

    @DeleteMapping("/posts/{id}")
    public ResponseEntity<Void> deletePost(@PathVariable UUID id) {
        adminService.deletePost(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports")
    public List<ReportResponse> getAllReports() {
        return adminService.getAllReports();
    }

    @PatchMapping("/reports/{id}")
    public ReportResponse handleReport(
            @PathVariable UUID id,
            @RequestBody AdminReportActionRequest request,
            @AuthenticationPrincipal String adminId) {
        return adminService.handleReport(id, UUID.fromString(adminId), request);
    }
}
