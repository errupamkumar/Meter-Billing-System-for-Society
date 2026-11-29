package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.Post;
import com.example.metermestrobackend.repository.PostRepository;
import com.example.metermestrobackend.security.SecurityUtils;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Posts within a channel. All reads/writes are tenant-scoped by the filter + listener. */
@Service
public class PostService {

    private final PostRepository postRepository;

    public PostService(PostRepository postRepository) {
        this.postRepository = postRepository;
    }

    public List<Post> listByChannel(String channelId) {
        return postRepository.findByChannelIdOrderByPinnedDescCreatedAtDesc(channelId);
    }

    public Post get(String id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Post not found: " + id));
    }

    @Transactional
    public Post create(Post post) {
        post.setId(null); // ensure insert; societyId auto-stamped by the tenant listener
        post.setAuthorUserId(SecurityUtils.getCurrentUserId());
        return postRepository.save(post);
    }

    @Transactional
    public Post update(String id, Post incoming) {
        Post existing = get(id);
        SecurityUtils.requireOwnerOrOffice(existing.getAuthorUserId(), "posts");
        existing.setBody(incoming.getBody());
        return postRepository.save(existing);
    }

    @Transactional
    public void delete(String id) {
        Post existing = get(id);
        SecurityUtils.requireOwnerOrOffice(existing.getAuthorUserId(), "posts");
        postRepository.delete(existing);
    }

    @Transactional
    public Post setPinned(String id, boolean pinned) {
        Post existing = get(id);
        existing.setPinned(pinned);
        return postRepository.save(existing);
    }
}
