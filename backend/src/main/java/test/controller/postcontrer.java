package test.controller;

import org.springframework.web.bind.annotation.RestController;

import test.dto.PostResponse;
import test.dto.UpdatePostRequest;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import test.service.PostService;

@RestController
@RequestMapping("/post")
public class postcontrer {
    private final PostService postService;

    postcontrer(PostService postService) {
        this.postService = postService;
    }

    @GetMapping()
    public ResponseEntity<String> hello() {
        return ResponseEntity.ok("hello from post");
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
}