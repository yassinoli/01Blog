package test.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import test.dto.CreatePostRequest;
import test.dto.PostResponse;
import test.entity.Post;
import test.entity.Users;
import test.repository.PostRepository;
import test.repository.UserRepository;

import java.util.List;
import java.util.UUID;

@Service
public class PostService {

  private final PostRepository postRepository;
  private final UserRepository userRepository;

  public PostService(PostRepository postRepository, UserRepository userRepository) {
    this.postRepository = postRepository;
    this.userRepository = userRepository;
  }

  public PostResponse createPost(CreatePostRequest request) {
    if (request.content() == null || request.content().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Post content is required");
    }
    Users author = userRepository.findById(request.authorId())
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    Post post = new Post(author, request.content().trim(), request.title());
    return toResponse(postRepository.save(post));
  }

  public List<PostResponse> getPostsByUser(UUID authorId) {
    return postRepository.findByAuthorIdOrderByCreatedAtDesc(authorId)
      .stream().map(this::toResponse).toList();
  }

  public List<PostResponse> getAllPosts() {
  return postRepository.findAllByOrderByCreatedAtDesc()
    .stream().map(this::toResponse).toList();
}

  public void deletePost(UUID postId, UUID userId) {
    Post post = postRepository.findById(postId)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    if (!post.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only delete your own posts");
    }
    postRepository.delete(post);
  }

  private PostResponse toResponse(Post post) {
    Users author = post.getAuthor();
    return new PostResponse(
      post.getId(),
      post.getContent(),
      post.getImageUrl(),
      post.getCreatedAt(),
      author.getId(),
      author.getUsername(),
      author.getProfileImageUrl()
    );
  }
}