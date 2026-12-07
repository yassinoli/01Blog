package test.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import test.dto.CommentResponse;
import test.dto.CreateCommentRequest;
import test.entity.Comment;
import test.entity.Post;
import test.entity.Users;
import test.repository.CommentRepository;
import test.repository.PostRepository;
import test.repository.UserRepository;
import java.util.List;
import java.util.UUID;

@Service
public class CommentService {

  private final CommentRepository commentRepository;
  private final PostRepository postRepository;
  private final UserRepository userRepository;

  public CommentService(CommentRepository commentRepository, PostRepository postRepository, UserRepository userRepository) {
    this.commentRepository = commentRepository;
    this.postRepository = postRepository;
    this.userRepository = userRepository;
  }

  public CommentResponse createComment(CreateCommentRequest request, UUID userId) {
    Post post = postRepository.findById(request.postId())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    Users author = userRepository.findById(userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    if (request.content() == null || request.content().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comment content is required");
    }
    Comment comment = new Comment(author, post, request.content().trim());
    return toResponse(commentRepository.save(comment));
  }

  public List<CommentResponse> getCommentsByPost(UUID postId) {
    return commentRepository.findByPostIdOrderByCreatedAtAsc(postId)
        .stream().map(this::toResponse).toList();
  }

  public void deleteComment(UUID commentId, UUID userId) {
    Comment comment = commentRepository.findById(commentId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found"));
    if (!comment.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only delete your own comments");
    }
    commentRepository.delete(comment);
  }

  private CommentResponse toResponse(Comment comment) {
    Users author = comment.getAuthor();
    return new CommentResponse(
        comment.getId(),
        comment.getContent(),
        comment.getCreatedAt(),
        author.getId(),
        author.getUsername(),
        author.getProfileImageUrl());
  }
}