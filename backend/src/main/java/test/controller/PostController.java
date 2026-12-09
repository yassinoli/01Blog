package test.controller;

import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import test.dto.CreatePostRequest;
import test.dto.PostResponse;
import test.dto.UpdatePostRequest;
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

  @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
public ResponseEntity<PostResponse> createPost(
    @RequestPart("post") String postJson,
    @RequestPart(value = "image", required = false) MultipartFile image,
    @AuthenticationPrincipal String userId) throws JsonProcessingException {
  CreatePostRequest request = new ObjectMapper().readValue(postJson, CreatePostRequest.class);
  PostResponse created = postService.createPost(request, image, UUID.fromString(userId));
  return ResponseEntity.status(HttpStatus.CREATED).body(created);
}

  @GetMapping
  public List<PostResponse> getAllPosts() {
    return postService.getAllPosts();
  }

  @GetMapping("/feed")
  public List<PostResponse> getFeedPosts(@AuthenticationPrincipal String userId) {
    return postService.getFeedPosts(UUID.fromString(userId));
  }

  @PutMapping("/{id}")
  public PostResponse updatePost(@PathVariable UUID id, @RequestBody UpdatePostRequest request,
      @AuthenticationPrincipal String userId) {
    return postService.updatePost(id, UUID.fromString(userId), request);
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
