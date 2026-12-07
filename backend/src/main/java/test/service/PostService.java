package test.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import test.dto.CreatePostRequest;
import test.dto.PostResponse;
import test.dto.UpdatePostRequest;
import test.entity.Post;
import test.entity.Users;
import test.repository.FollowRepository;
import test.repository.PostRepository;
import test.repository.UserRepository;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@Service
public class PostService {

  private final PostRepository postRepository;
  private final UserRepository userRepository;
  private final FollowRepository followRepository;
  private final FileStorageService fileStorageService;

  public PostService(PostRepository postRepository, UserRepository userRepository, FollowRepository followRepository,
      FileStorageService fileStorageService) {
    this.postRepository = postRepository;
    this.userRepository = userRepository;
    this.followRepository = followRepository;
    this.fileStorageService = fileStorageService;
  }

  public PostResponse createPost(CreatePostRequest request, MultipartFile image, UUID userId) {
    Users author = userRepository.findById(userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    if (request.content() == null || request.content().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Post content is required");
    }
    Post post = new Post(author, request.content().trim(), request.title());
    if (image != null && !image.isEmpty()) {
      try {
        post.setImageUrl(fileStorageService.store(image));
      } catch (IOException e) {
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save image");
      }
    }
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

  public List<PostResponse> getFeedPosts(UUID userId) {
    List<UUID> authorIds = followRepository.findByFollowerId(userId)
        .stream()
        .map(follow -> follow.getFollowing().getId())
        .collect(java.util.stream.Collectors.toList());
    authorIds.add(userId); // your own posts too
    return postRepository.findByAuthorIdInOrderByCreatedAtDesc(authorIds)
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

  public PostResponse updatePost(UUID postId, UUID userId, UpdatePostRequest request) {
    Post post = postRepository.findById(postId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    if (!post.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only edit your own posts");
    }
    if (request.title() != null && !request.title().isBlank()) {
      post.setTitle(request.title().trim());
    }
    if (request.content() != null && !request.content().isBlank()) {
      post.setContent(request.content().trim());
    }
    return toResponse(postRepository.save(post));
  }

  private PostResponse toResponse(Post post) {
    Users author = post.getAuthor();
    return new PostResponse(
        post.getId(),
        post.getTitle(),
        post.getContent(),
        post.getImageUrl(),
        post.getCreatedAt(),
        author.getId(),
        author.getUsername(),
        author.getProfileImageUrl());
  }
}