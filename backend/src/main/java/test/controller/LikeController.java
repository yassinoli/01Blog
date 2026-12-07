package test.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import test.service.LikeService;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/likes")
public class LikeController {

  private final LikeService likeService;

  public LikeController(LikeService likeService) {
    this.likeService = likeService;
  }

  @PostMapping
  public Map<String, Boolean> like(@RequestBody Map<String, UUID> body, @AuthenticationPrincipal String userId) {
    boolean liked = likeService.likePost(body.get("postId"), UUID.fromString(userId));
    return Map.of("liked", liked);
  }

  @DeleteMapping
  public void unlike(@RequestParam UUID postId, @AuthenticationPrincipal String userId) {
    likeService.unlikePost(postId, UUID.fromString(userId));
  }

  @GetMapping("/is-liked")
  public Map<String, Boolean> isLiked(@RequestParam UUID postId, @AuthenticationPrincipal String userId) {
    return Map.of("liked", likeService.isLiked(postId, UUID.fromString(userId)));
  }

  @GetMapping("/count/{postId}")
  public Map<String, Long> count(@PathVariable UUID postId) {
    return Map.of("count", likeService.countLikes(postId));
  }
}

