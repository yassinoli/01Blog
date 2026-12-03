package test.controller;

import lombok.RequiredArgsConstructor;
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
  public Map<String, Object> follow(@RequestBody FollowRequest req) {
    boolean following = followService.follow(req.followerId(), req.followingId());
    return Map.of("followerId", req.followerId(), "followingId", req.followingId(), "following", following);
  }

  @DeleteMapping
  public Map<String, Object> unfollow(@RequestParam UUID followerId, @RequestParam UUID followingId) {
    boolean following = followService.unfollow(followerId, followingId);
    return Map.of("followerId", followerId, "followingId", followingId, "following", following);
  }

  @GetMapping("/is-following")
  public Map<String, Object> isFollowing(@RequestParam UUID followerId, @RequestParam UUID followingId) {
    return Map.of("following", followService.isFollowing(followerId, followingId));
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