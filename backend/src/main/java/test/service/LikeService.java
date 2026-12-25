package test.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import test.entity.Like;
import test.entity.Post;
import test.entity.Users;
import test.repository.LikeRepository;
import test.repository.PostRepository;
import test.repository.UserRepository;
import java.util.UUID;

@Service
public class LikeService {

  private final LikeRepository likeRepository;
  private final PostRepository postRepository;
  private final UserRepository userRepository;
  private final NotificationService notificationService;

  public LikeService(LikeRepository likeRepository, PostRepository postRepository, UserRepository userRepository,
      NotificationService notificationService) {
    this.likeRepository = likeRepository;
    this.postRepository = postRepository;
    this.userRepository = userRepository;
    this.notificationService = notificationService;
  }

  @Transactional
  public boolean likePost(UUID postId, UUID userId) {
    Post post = postRepository.findById(postId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
    Users user = userRepository.findById(userId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    if (likeRepository.existsByUserIdAndPostId(userId, postId)) {
      return true; // already liked, nothing to do
    }
    likeRepository.save(new Like(user, post));
    notificationService.notifyPostLiked(user, post);
    return true;
  }

  @Transactional
  public void unlikePost(UUID postId, UUID userId) {
    likeRepository.deleteByUserIdAndPostId(userId, postId);
  }

  public boolean isLiked(UUID postId, UUID userId) {
    return likeRepository.existsByUserIdAndPostId(userId, postId);
  }

  public long countLikes(UUID postId) {
    return likeRepository.countByPostId(postId);
  }
}
