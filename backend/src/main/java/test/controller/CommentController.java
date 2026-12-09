package test.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import test.dto.CommentResponse;
import test.dto.CreateCommentRequest;
import test.service.CommentService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/comments")
public class CommentController {

  private final CommentService commentService;

  public CommentController(CommentService commentService) {
    this.commentService = commentService;
  }

  @PostMapping
  public ResponseEntity<CommentResponse> create(@RequestBody CreateCommentRequest request, @AuthenticationPrincipal String userId) {
    CommentResponse created = commentService.createComment(request, UUID.fromString(userId));
    return ResponseEntity.status(HttpStatus.CREATED).body(created);
  }

  @GetMapping("/post/{postId}")
  public List<CommentResponse> getByPost(@PathVariable UUID postId) {
    return commentService.getCommentsByPost(postId);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<Void> delete(
      @PathVariable UUID id,
      @AuthenticationPrincipal String userId,
      Authentication authentication) {
    boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
        .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    commentService.deleteComment(id, UUID.fromString(userId), isAdmin);
    return ResponseEntity.noContent().build();
  }
}
