package test.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import test.dto.CreatePostRequest;
import test.dto.PostResponse;
import test.service.PostService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/posts")
public class PostController {

  private final PostService postService;

  public PostController(PostService postService) {
    this.postService = postService;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public PostResponse createPost(@RequestBody CreatePostRequest request) {
    return postService.createPost(request);
  }

  @GetMapping
  public List<PostResponse> getAllPosts() {
    return postService.getAllPosts();
  }

  @GetMapping("/user/{userId}")
  public List<PostResponse> getPostsByUser(@PathVariable UUID userId) {
    return postService.getPostsByUser(userId);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void deletePost(@PathVariable UUID id, @AuthenticationPrincipal String userId) {
    postService.deletePost(id, UUID.fromString(userId));
  }
}