package test.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import test.entity.Follow;
import test.entity.Users;
import test.repository.FollowRepository;
import test.repository.UserRepository;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FollowService {

  private final FollowRepository followRepository;
  private final UserRepository userRepository;
  private final NotificationService notificationService;

  @Transactional
  public boolean follow(UUID followerId, UUID followingId) {
    if (followerId.equals(followingId)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot follow yourself");
    }
    Users follower = userRepository.findById(followerId)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Follower not found"));
    Users following = userRepository.findById(followingId)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User to follow not found"));

    if (followRepository.existsByFollowerIdAndFollowingId(followerId, followingId)) {
      return true; // already following
    }
    followRepository.save(new Follow(follower, following));
    notificationService.notifyFollowed(follower, following);
    return true;
  }

  @Transactional
  public boolean unfollow(UUID followerId, UUID followingId) {
    followRepository.deleteByFollowerIdAndFollowingId(followerId, followingId);
    return false;
  }

  public boolean isFollowing(UUID followerId, UUID followingId) {
    return followRepository.existsByFollowerIdAndFollowingId(followerId, followingId);
  }

  public long followersCount(UUID userId) {
    return followRepository.countByFollowingId(userId);
  }

  public long followingCount(UUID userId) {
    return followRepository.countByFollowerId(userId);
  }
}
