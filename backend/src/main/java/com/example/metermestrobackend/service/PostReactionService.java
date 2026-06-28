package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.PostReaction;
import com.example.metermestrobackend.repository.PostReactionRepository;
import com.example.metermestrobackend.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/** "Like" reactions on a post. All reads/writes are tenant-scoped by the filter + listener. */
@Service
public class PostReactionService {

    private final PostReactionRepository postReactionRepository;

    public PostReactionService(PostReactionRepository postReactionRepository) {
        this.postReactionRepository = postReactionRepository;
    }

    /**
     * Toggle the current user's like on a post: removes it if present (returns false), otherwise
     * creates it (returns true).
     */
    @Transactional
    public boolean toggleLike(String postId) {
        String userId = SecurityUtils.getCurrentUserId();
        Optional<PostReaction> existing = postReactionRepository.findByPostIdAndUserId(postId, userId);
        if (existing.isPresent()) {
            postReactionRepository.delete(existing.get());
            return false;
        }
        PostReaction reaction = new PostReaction();
        reaction.setPostId(postId);
        reaction.setUserId(userId);
        postReactionRepository.save(reaction);
        return true;
    }

    public long countLikes(String postId) {
        return postReactionRepository.countByPostId(postId);
    }
}
