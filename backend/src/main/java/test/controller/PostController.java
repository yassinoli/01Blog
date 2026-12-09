package test.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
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
      @RequestPart(value = "media", required = false) MultipartFile media,
      @RequestPart(value = "image", required = false) MultipartFile image,
      @AuthenticationPrincipal String userId) throws JsonProcessingException {
    CreatePostRequest request = new ObjectMapper().readValue(postJson, CreatePostRequest.class);
    MultipartFile file = (media != null && !media.isEmpty()) ? media : image;
    PostResponse created = postService.createPost(request, file, UUID.fromString(userId));
    return ResponseEntity.status(HttpStatus.CREATED).body(created);
  }

  @GetMapping
  public List<PostResponse> getAllPosts(
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "50") int size,
      @AuthenticationPrincipal String userId) {
    return postService.getAllPosts(UUID.fromString(userId), page, Math.min(size, 100));
  }

  @GetMapping("/feed")
  public List<PostResponse> getFeedPosts(
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "50") int size,
      @AuthenticationPrincipal String userId) {
    return postService.getFeedPosts(UUID.fromString(userId), page, Math.min(size, 100));
  }

  @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
  public PostResponse updatePostJson(
      @PathVariable UUID id,
      @RequestBody UpdatePostRequest request,
      @AuthenticationPrincipal String userId,
      Authentication authentication) {
    return postService.updatePost(id, UUID.fromString(userId), isAdmin(authentication), request, null);
  }

  @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public PostResponse updatePostMultipart(
      @PathVariable UUID id,
      @RequestPart("post") String postJson,
      @RequestPart(value = "media", required = false) MultipartFile media,
      @RequestPart(value = "image", required = false) MultipartFile image,
      @AuthenticationPrincipal String userId,
      Authentication authentication) throws JsonProcessingException {
    UpdatePostRequest request = new ObjectMapper().readValue(postJson, UpdatePostRequest.class);
    MultipartFile file = (media != null && !media.isEmpty()) ? media : image;
    return postService.updatePost(id, UUID.fromString(userId), isAdmin(authentication), request, file);
  }

  @GetMapping("/user/{authorId}")
  public List<PostResponse> getPostsByUser(@PathVariable UUID authorId, @AuthenticationPrincipal String userId) {
    return postService.getPostsByUser(authorId, UUID.fromString(userId));
  }

  @GetMapping("/liked/{targetUserId}")
  public List<PostResponse> getLikedPostsByUser(@PathVariable UUID targetUserId, @AuthenticationPrincipal String userId) {
    return postService.getLikedPostsByUser(targetUserId, UUID.fromString(userId));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void deletePost(
      @PathVariable UUID id,
      @AuthenticationPrincipal String userId,
      Authentication authentication) {
    postService.deletePost(id, UUID.fromString(userId), isAdmin(authentication));
  }

  private boolean isAdmin(Authentication authentication) {
    return authentication != null && authentication.getAuthorities().stream()
        .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
  }
}
