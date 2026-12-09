package test.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import test.entity.Report;

import java.util.List;
import java.util.UUID;

public interface ReportRepository extends JpaRepository<Report, UUID> {
    List<Report> findAllByOrderByCreatedAtDesc();

    List<Report> findByStatusOrderByCreatedAtDesc(String status);

    long countByStatus(String status);

    List<Report> findByReportedPostId(UUID postId);

    void deleteByReportedPostId(UUID postId);

    void deleteByReporterIdOrReportedUserId(UUID reporterId, UUID reportedUserId);
}
