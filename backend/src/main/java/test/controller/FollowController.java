package test.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import test.service.FollowService;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/follows")
@RequiredArgsConstructor
public class FollowController {

  private final FollowService followService;

  public record FollowRequest(UUID followerId, UUID followingId) {}

  @PostMapping
  public Map<String, Object> follow(@RequestBody FollowRequest req, @AuthenticationPrincipal String userId) {
    UUID followerId = UUID.fromString(userId);
    boolean following = followService.follow(followerId, req.followingId());
    return Map.of("followerId", followerId, "followingId", req.followingId(), "following", following);
  }

  @DeleteMapping
  public Map<String, Object> unfollow(
      @RequestParam(required = false) UUID followerId,
      @RequestParam UUID followingId,
      @AuthenticationPrincipal String userId) {
    UUID actualFollowerId = UUID.fromString(userId);
    boolean following = followService.unfollow(actualFollowerId, followingId);
    return Map.of("followerId", actualFollowerId, "followingId", followingId, "following", following);
  }

  @GetMapping("/is-following")
  public Map<String, Object> isFollowing(
      @RequestParam(required = false) UUID followerId,
      @RequestParam UUID followingId,
      @AuthenticationPrincipal String userId) {
    UUID actualFollowerId = followerId != null ? followerId : UUID.fromString(userId);
    return Map.of("following", followService.isFollowing(actualFollowerId, followingId));
  }

  @GetMapping("/count/followers/{userId}")
  public Map<String, Object> followersCount(@PathVariable UUID userId) {
    return Map.of("count", followService.followersCount(userId));
  }

  @GetMapping("/count/following/{userId}")
  public Map<String, Object> followingCount(@PathVariable UUID userId) {
    return Map.of("count", followService.followingCount(userId));
  }
}
