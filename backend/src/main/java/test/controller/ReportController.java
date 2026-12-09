package test.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import test.dto.CreateReportRequest;
import test.dto.ReportResponse;
import test.service.ReportService;

import java.util.UUID;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    public ResponseEntity<ReportResponse> createReport(
            @RequestBody CreateReportRequest request,
            @AuthenticationPrincipal String userId) {
        ReportResponse created = reportService.createReport(request, UUID.fromString(userId));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
