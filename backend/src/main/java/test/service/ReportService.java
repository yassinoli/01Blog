package test.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import test.dto.CreateReportRequest;
import test.dto.ReportResponse;
import test.entity.Post;
import test.entity.Report;
import test.entity.Users;
import test.repository.PostRepository;
import test.repository.ReportRepository;
import test.repository.UserRepository;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final PostRepository postRepository;

    @Transactional
    public ReportResponse createReport(CreateReportRequest request, UUID reporterId) {
        if (request.reportedUserId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reported user is required");
        }
        if (request.reason() == null || request.reason().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Report reason is required");
        }
        if (reporterId.equals(request.reportedUserId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot report yourself");
        }

        Users reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reporter not found"));
        Users reportedUser = userRepository.findById(request.reportedUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reported user not found"));

        Post reportedPost = null;
        if (request.reportedPostId() != null) {
            reportedPost = postRepository.findById(request.reportedPostId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reported post not found"));
        }

        Report report = new Report(reporter, reportedUser, reportedPost, request.reason().trim());
        Report saved = reportRepository.save(report);
        return toResponse(saved);
    }

    public ReportResponse toResponse(Report report) {
        Post post = report.getReportedPost();
        return new ReportResponse(
                report.getId(),
                report.getReporter().getId(),
                report.getReporter().getUsername(),
                report.getReportedUser().getId(),
                report.getReportedUser().getUsername(),
                report.getReportedUser().isBanned(),
                post != null ? post.getId() : null,
                post != null ? post.getTitle() : null,
                post != null && post.isHidden(),
                report.getReason(),
                report.getStatus(),
                report.getAdminNote(),
                report.getCreatedAt(),
                report.getResolvedAt());
    }
}
