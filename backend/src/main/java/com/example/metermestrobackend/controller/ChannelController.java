package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.model.Channel;
import com.example.metermestrobackend.model.Post;
import com.example.metermestrobackend.service.ChannelService;
import com.example.metermestrobackend.service.PostService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Community social channels. Any authenticated member of the society can browse channels and their
 * posts; creating/updating requires admin or staff, deleting requires admin. Tenant-scoped.
 */
@RestController
@RequestMapping("/api/channels")
public class ChannelController {

    private final ChannelService channelService;
    private final PostService postService;

    public ChannelController(ChannelService channelService, PostService postService) {
        this.channelService = channelService;
        this.postService = postService;
    }

    @GetMapping
    public ResponseEntity<List<Channel>> list() {
        return ResponseEntity.ok(channelService.listAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Channel> get(@PathVariable String id) {
        return ResponseEntity.ok(channelService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<Channel> create(@Valid @RequestBody Channel channel) {
        return ResponseEntity.ok(channelService.create(channel));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public ResponseEntity<Channel> update(@PathVariable String id, @RequestBody Channel channel) {
        return ResponseEntity.ok(channelService.update(id, channel));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        channelService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{channelId}/posts")
    public ResponseEntity<List<Post>> posts(@PathVariable String channelId) {
        return ResponseEntity.ok(postService.listByChannel(channelId));
    }
}
