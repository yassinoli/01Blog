package test;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import test.config.JwtUtil;
import test.dto.AdminReportActionRequest;
import test.dto.CreateReportRequest;
import test.dto.LoginRequest;
import test.dto.RegisterRequest;
import test.entity.Post;
import test.entity.Report;
import test.entity.Users;
import test.repository.*;
import test.service.*;

import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ServiceUnitTests {

    @Test
    void jwtUtilGeneratesValidatesAndRevokesToken() {
        JwtUtil jwtUtil = new JwtUtil();
        UUID userId = UUID.randomUUID();
        String token = jwtUtil.generateToken(userId, "alice", "ADMIN");

        assertTrue(jwtUtil.isValid(token));
        assertEquals(userId.toString(), jwtUtil.extractUserId(token));
        assertEquals("ADMIN", jwtUtil.extractRole(token));

        jwtUtil.revokeToken(token);
        assertFalse(jwtUtil.isValid(token));
    }

    @Test
    void fileStorageSupportsImageAndVideoAndRejectsInvalid(@TempDir Path tempDir) throws Exception {
        FileStorageService storage = new FileStorageService();
        storage.init();

        MockMultipartFile image = new MockMultipartFile("file", "photo.png", "image/png", new byte[]{1, 2, 3});
        var storedImg = storage.storeMedia(image, true);
        assertEquals("IMAGE", storedImg.mediaType());
        assertTrue(storedImg.url().startsWith("/uploads/"));
        storage.deleteStoredFile(storedImg.url());

        MockMultipartFile video = new MockMultipartFile("file", "clip.mp4", "video/mp4", new byte[]{1, 2, 3});
        var storedVid = storage.storeMedia(video, true);
        assertEquals("VIDEO", storedVid.mediaType());
        storage.deleteStoredFile(storedVid.url());

        MockMultipartFile textFile = new MockMultipartFile("file", "evil.txt", "text/plain", new byte[]{1, 2, 3});
        assertThrows(IllegalArgumentException.class, () -> storage.storeMedia(textFile, true));
    }

    @Test
    void authServiceBlocksBannedUserAndForcesUserRoleOnRegister() throws Exception {
        UserRepository userRepo = mock(UserRepository.class);
        FileStorageService storage = mock(FileStorageService.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        JwtUtil jwtUtil = new JwtUtil();
        AuthService authService = new AuthService(userRepo, encoder, storage, jwtUtil);

        when(userRepo.existsByEmail("alice@test.com")).thenReturn(false);
        when(userRepo.existsByUsername("alice")).thenReturn(false);
        when(userRepo.save(any(Users.class))).thenAnswer(inv -> inv.getArgument(0));

        Users registered = authService.register(
                new RegisterRequest("Alice", "Smith", "alice", "alice@test.com", "password123", "Hello"),
                null
        );
        assertEquals("USER", registered.getRole());
        assertFalse(registered.isBanned());

        registered.setId(UUID.randomUUID());
        registered.setBanned(true);
        when(userRepo.findByUsername("alice")).thenReturn(Optional.of(registered));

        assertThrows(LockedException.class, () -> authService.login(new LoginRequest("alice", "password123")));
    }

    @Test
    void reportServiceRejectsSelfReportAndCreatesValidReport() {
        ReportRepository reportRepo = mock(ReportRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        PostRepository postRepo = mock(PostRepository.class);
        ReportService service = new ReportService(reportRepo, userRepo, postRepo);

        UUID id = UUID.randomUUID();
        assertThrows(ResponseStatusException.class,
                () -> service.createReport(new CreateReportRequest(id, null, "Spam"), id));

        UUID targetId = UUID.randomUUID();
        Users reporter = new Users();
        reporter.setId(id);
        reporter.setUsername("bob");
        Users target = new Users();
        target.setId(targetId);
        target.setUsername("eve");

        when(userRepo.findById(id)).thenReturn(Optional.of(reporter));
        when(userRepo.findById(targetId)).thenReturn(Optional.of(target));
        when(reportRepo.save(any(Report.class))).thenAnswer(inv -> {
            Report r = inv.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });

        var res = service.createReport(new CreateReportRequest(targetId, null, "Offensive language"), id);
        assertEquals("PENDING", res.status());
        assertEquals("eve", res.reportedUsername());
    }

    @Test
    void adminServicePreventsSelfBanAndHandlesBanReport() {
        UserRepository userRepo = mock(UserRepository.class);
        PostRepository postRepo = mock(PostRepository.class);
        ReportRepository reportRepo = mock(ReportRepository.class);
        LikeRepository likeRepo = mock(LikeRepository.class);
        CommentRepository commentRepo = mock(CommentRepository.class);
        FollowRepository followRepo = mock(FollowRepository.class);
        NotificationRepository notifRepo = mock(NotificationRepository.class);
        PostService postService = mock(PostService.class);
        FileStorageService storage = mock(FileStorageService.class);
        UserService userService = new UserService(userRepo, storage);
        ReportService reportService = new ReportService(reportRepo, userRepo, postRepo);

        AdminService adminService = new AdminService(
                userRepo, postRepo, reportRepo, likeRepo, commentRepo,
                followRepo, notifRepo, postService, userService, reportService, storage
        );

        UUID adminId = UUID.randomUUID();
        assertThrows(ResponseStatusException.class, () -> adminService.setUserBan(adminId, adminId, true));

        Users reporter = new Users();
        reporter.setId(UUID.randomUUID());
        reporter.setUsername("reporter");

        Users offender = new Users();
        offender.setId(UUID.randomUUID());
        offender.setUsername("offender");
        offender.setBanned(false);

        Report report = new Report(reporter, offender, (Post) null, "Harassment");
        report.setId(UUID.randomUUID());

        when(reportRepo.findById(report.getId())).thenReturn(Optional.of(report));
        when(userRepo.findById(offender.getId())).thenReturn(Optional.of(offender));
        when(userRepo.save(any(Users.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reportRepo.save(any(Report.class))).thenAnswer(inv -> inv.getArgument(0));

        var result = adminService.handleReport(report.getId(), adminId, new AdminReportActionRequest("BAN_USER", "Confirmed"));
        assertTrue(offender.isBanned());
        assertEquals("RESOLVED", result.status());
    }
}
