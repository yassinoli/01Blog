package test.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import test.dto.*;
import test.entity.Post;
import test.entity.Report;
import test.entity.Users;
import test.repository.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final ReportRepository reportRepository;
    private final LikeRepository likeRepository;
    private final CommentRepository commentRepository;
    private final FollowRepository followRepository;
    private final NotificationRepository notificationRepository;
    private final PostService postService;
    private final UserService userService;
    private final ReportService reportService;
    private final FileStorageService fileStorageService;

    public AdminStatsResponse getStats() {
        return new AdminStatsResponse(
                userRepository.count(),
                userRepository.countByBannedTrue(),
                postRepository.count(),
                postRepository.countByHiddenTrue(),
                reportRepository.countByStatus("PENDING"),
                reportRepository.count());
    }

    public List<profileResponse> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(userService::toProfileResponse)
                .toList();
    }

    @Transactional
    public profileResponse setUserBan(UUID targetUserId, UUID adminId, boolean banned) {
        if (targetUserId.equals(adminId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot ban your own account");
        }
        Users user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.setBanned(banned);
        return userService.toProfileResponse(userRepository.save(user));
    }

    @Transactional
    public profileResponse setUserRole(UUID targetUserId, UUID adminId, String role) {
        if (targetUserId.equals(adminId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot change your own role");
        }
        String normalized = role != null ? role.trim().toUpperCase() : "";
        if (!normalized.equals("USER") && !normalized.equals("ADMIN")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role must be USER or ADMIN");
        }
        Users user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.setRole(normalized);
        return userService.toProfileResponse(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(UUID targetUserId, UUID adminId) {
        if (targetUserId.equals(adminId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot delete your own account");
        }
        Users user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        List<Post> userPosts = postRepository.findByAuthorIdOrderByCreatedAtDesc(targetUserId);
        for (Post post : userPosts) {
            postService.deletePostWithRelations(post);
        }

        likeRepository.deleteByUserId(targetUserId);
        commentRepository.deleteByAuthorId(targetUserId);
        followRepository.deleteByFollowerIdOrFollowingId(targetUserId, targetUserId);
        notificationRepository.deleteByRecipientIdOrActorId(targetUserId, targetUserId);
        reportRepository.deleteByReporterIdOrReportedUserId(targetUserId, targetUserId);
        fileStorageService.deleteStoredFile(user.getProfileImageUrl());
        userRepository.delete(user);
    }

    public List<PostResponse> getAllPosts(UUID adminId) {
        return postRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(p -> postService.toResponse(p, adminId))
                .toList();
    }

    @Transactional
    public PostResponse setPostHidden(UUID postId, UUID adminId, boolean hidden) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        post.setHidden(hidden);
        return postService.toResponse(postRepository.save(post), adminId);
    }

    @Transactional
    public void deletePost(UUID postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        postService.deletePostWithRelations(post);
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> getAllReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(reportService::toResponse)
                .toList();
    }

    @Transactional
    public ReportResponse handleReport(UUID reportId, UUID adminId, AdminReportActionRequest request) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));

        String action = request.action() != null ? request.action().trim().toUpperCase() : "RESOLVE";
        if (request.adminNote() != null && !request.adminNote().isBlank()) {
            report.setAdminNote(request.adminNote().trim());
        }

        switch (action) {
            case "DISMISS" -> {
                report.setStatus("DISMISSED");
                report.setResolvedAt(Instant.now());
            }
            case "RESOLVE" -> {
                report.setStatus("RESOLVED");
                report.setResolvedAt(Instant.now());
            }
            case "BAN_USER" -> {
                setUserBan(report.getReportedUser().getId(), adminId, true);
                report.setStatus("RESOLVED");
                report.setResolvedAt(Instant.now());
            }
            case "HIDE_POST" -> {
                if (report.getReportedPost() == null) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This report is not linked to a post");
                }
                setPostHidden(report.getReportedPost().getId(), adminId, true);
                report.setStatus("RESOLVED");
                report.setResolvedAt(Instant.now());
            }
            case "DELETE_POST" -> {
                if (report.getReportedPost() == null) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This report is not linked to a post");
                }
                UUID postId = report.getReportedPost().getId();
                report.setStatus("RESOLVED");
                report.setResolvedAt(Instant.now());
                report.setReportedPost(null);
                reportRepository.save(report);
                deletePost(postId);
                return reportService.toResponse(report);
            }
            case "DELETE_USER" -> {
                UUID reportedUserId = report.getReportedUser().getId();
                ReportResponse snapshot = new ReportResponse(
                        report.getId(),
                        report.getReporter().getId(),
                        report.getReporter().getUsername(),
                        reportedUserId,
                        report.getReportedUser().getUsername(),
                        true,
                        null,
                        null,
                        false,
                        report.getReason(),
                        "RESOLVED",
                        report.getAdminNote(),
                        report.getCreatedAt(),
                        Instant.now());
                deleteUser(reportedUserId, adminId);
                return snapshot;
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported action: " + action);
        }

        return reportService.toResponse(reportRepository.save(report));
    }
}
