package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.model.Post;
import com.example.metermestrobackend.model.PostComment;
import com.example.metermestrobackend.service.PostCommentService;
import com.example.metermestrobackend.service.PostReactionService;
import com.example.metermestrobackend.service.PostService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Posts, their comments and likes within a social channel. Any authenticated member of the society
 * can post, comment and like; pinning is restricted to admin/staff. Tenant-scoped.
 */
@RestController
@RequestMapping("/api/posts")
public class PostController {

    private final PostService postService;
    private final PostCommentService commentService;
    private final PostReactionService reactionService;

    public PostController(PostService postService,
                          PostCommentService commentService,
                          PostReactionService reactionService) {
        this.postService = postService;
        this.commentService = commentService;
        this.reactionService = reactionService;
    }

    @PostMapping
    public ResponseEntity<Post> create(@Valid @RequestBody Post post) {
        return ResponseEntity.ok(postService.create(post));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Post> get(@PathVariable String id) {
        return ResponseEntity.ok(postService.get(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Post> update(@PathVariable String id, @RequestBody Post post) {
        return ResponseEntity.ok(postService.update(id, post));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        postService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/pin")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<Post> pin(@PathVariable String id, @RequestParam boolean pinned) {
        return ResponseEntity.ok(postService.setPinned(id, pinned));
    }

    @GetMapping("/{id}/comments")
    public ResponseEntity<List<PostComment>> comments(@PathVariable String id) {
        return ResponseEntity.ok(commentService.listByPost(id));
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<PostComment> addComment(@PathVariable String id, @Valid @RequestBody PostComment comment) {
        comment.setPostId(id);
        return ResponseEntity.ok(commentService.add(comment));
    }

    @PutMapping("/{id}/like")
    public ResponseEntity<Map<String, Object>> like(@PathVariable String id) {
        return ResponseEntity.ok(Map.of(
                "liked", reactionService.toggleLike(id),
                "likes", reactionService.countLikes(id)));
    }
}
