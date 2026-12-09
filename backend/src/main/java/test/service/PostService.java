package test.service;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import test.dto.CreatePostRequest;
import test.dto.PostResponse;
import test.dto.UpdatePostRequest;
import test.entity.Post;
import test.entity.Users;
import test.repository.*;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@Service
public class PostService {

  private final PostRepository postRepository;
  private final UserRepository userRepository;
  private final FollowRepository followRepository;
  private final LikeRepository likeRepository;
  private final CommentRepository commentRepository;
  private final NotificationRepository notificationRepository;
  private final ReportRepository reportRepository;
  private final FileStorageService fileStorageService;
  private final NotificationService notificationService;

  public PostService(
      PostRepository postRepository,
      UserRepository userRepository,
      FollowRepository followRepository,
      LikeRepository likeRepository,
      CommentRepository commentRepository,
      NotificationRepository notificationRepository,
      ReportRepository reportRepository,
      FileStorageService fileStorageService,
      NotificationService notificationService) {
    this.postRepository = postRepository;
    this.userRepository = userRepository;
    this.followRepository = followRepository;
    this.likeRepository = likeRepository;
    this.commentRepository = commentRepository;
    this.notificationRepository = notificationRepository;
    this.reportRepository = reportRepository;
    this.fileStorageService = fileStorageService;
    this.notificationService = notificationService;
  }

  @Transactional
  public PostResponse createPost(CreatePostRequest request, MultipartFile media, UUID userId) {
    Users author = userRepository.findById(userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    if (request.title() == null || request.title().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Post title is required");
    }
    if (request.content() == null || request.content().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Post content is required");
    }
    Post post = new Post(author, request.content().trim(), request.title().trim());
    if (media != null && !media.isEmpty()) {
      try {
        FileStorageService.StoredMedia stored = fileStorageService.storeMedia(media, true);
        post.setImageUrl(stored.url());
        post.setMediaType(stored.mediaType());
      } catch (IllegalArgumentException e) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
      } catch (IOException e) {
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save media");
      }
    }
    Post saved = postRepository.save(post);
    notificationService.notifyFollowersOnNewPost(author, saved);
    return toResponse(saved, userId);
  }

  public List<PostResponse> getPostsByUser(UUID authorId, UUID currentUserId) {
    return postRepository.findByAuthorIdAndHiddenFalseOrderByCreatedAtDesc(authorId)
        .stream()
        .filter(p -> !p.getAuthor().isBanned())
        .map(p -> toResponse(p, currentUserId))
        .toList();
  }

  public List<PostResponse> getLikedPostsByUser(UUID targetUserId, UUID currentUserId) {
    return likeRepository.findLikedPostsByUserId(targetUserId)
        .stream()
        .map(p -> toResponse(p, currentUserId))
        .toList();
  }

  public List<PostResponse> getAllPosts(UUID currentUserId, int page, int size) {
    return postRepository.findByHiddenFalseAndAuthorBannedFalseOrderByCreatedAtDesc(PageRequest.of(page, size))
        .stream()
        .map(p -> toResponse(p, currentUserId))
        .toList();
  }

  public List<PostResponse> getFeedPosts(UUID userId, int page, int size) {
    List<UUID> authorIds = followRepository.findByFollowerId(userId)
        .stream()
        .map(follow -> follow.getFollowing().getId())
        .collect(java.util.stream.Collectors.toList());
    authorIds.add(userId);
    return postRepository.findByAuthorIdInAndHiddenFalseAndAuthorBannedFalseOrderByCreatedAtDesc(
            authorIds, PageRequest.of(page, size))
        .stream()
        .map(p -> toResponse(p, userId))
        .toList();
  }

  @Transactional
  public void deletePost(UUID postId, UUID userId, boolean isAdmin) {
    Post post = postRepository.findById(postId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    if (!post.getAuthor().getId().equals(userId) && !isAdmin) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only delete your own posts");
    }
    deletePostWithRelations(post);
  }

  @Transactional
  public void deletePostWithRelations(Post post) {
    UUID postId = post.getId();
    likeRepository.deleteByPostId(postId);
    commentRepository.deleteByPostId(postId);
    notificationRepository.deleteByPostId(postId);
    reportRepository.findByReportedPostId(postId).forEach(r -> {
      r.setReportedPost(null);
      reportRepository.save(r);
    });
    fileStorageService.deleteStoredFile(post.getImageUrl());
    postRepository.delete(post);
  }

  @Transactional
  public PostResponse updatePost(UUID postId, UUID userId, boolean isAdmin, UpdatePostRequest request, MultipartFile media) {
    Post post = postRepository.findById(postId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    if (!post.getAuthor().getId().equals(userId) && !isAdmin) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only edit your own posts");
    }
    if (request.title() != null && !request.title().isBlank()) {
      post.setTitle(request.title().trim());
    }
    if (request.content() != null && !request.content().isBlank()) {
      post.setContent(request.content().trim());
    }
    if (Boolean.TRUE.equals(request.removeMedia())) {
      fileStorageService.deleteStoredFile(post.getImageUrl());
      post.setImageUrl(null);
      post.setMediaType(null);
    }
    if (media != null && !media.isEmpty()) {
      try {
        fileStorageService.deleteStoredFile(post.getImageUrl());
        FileStorageService.StoredMedia stored = fileStorageService.storeMedia(media, true);
        post.setImageUrl(stored.url());
        post.setMediaType(stored.mediaType());
      } catch (IllegalArgumentException e) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
      } catch (IOException e) {
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save media");
      }
    }
    return toResponse(postRepository.save(post), userId);
  }

  public PostResponse toResponse(Post post, UUID currentUserId) {
    Users author = post.getAuthor();
    String mediaType = post.getMediaType();
    if (mediaType == null && post.getImageUrl() != null) {
      String lower = post.getImageUrl().toLowerCase();
      mediaType = (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".ogg") || lower.endsWith(".mov"))
          ? "VIDEO"
          : "IMAGE";
    }
    long likesCount = likeRepository.countByPostId(post.getId());
    long commentsCount = commentRepository.countByPostId(post.getId());
    boolean likedByMe = currentUserId != null && likeRepository.existsByUserIdAndPostId(currentUserId, post.getId());

    return new PostResponse(
        post.getId(),
        post.getTitle(),
        post.getContent(),
        post.getImageUrl(),
        mediaType,
        post.isHidden(),
        post.getCreatedAt(),
        author.getId(),
        author.getUsername(),
        author.getFirstName(),
        author.getLastName(),
        author.getProfileImageUrl(),
        likesCount,
        commentsCount,
        likedByMe);
  }
}
