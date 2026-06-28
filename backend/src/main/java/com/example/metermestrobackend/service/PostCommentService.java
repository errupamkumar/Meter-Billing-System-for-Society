package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.PostComment;
import com.example.metermestrobackend.repository.PostCommentRepository;
import com.example.metermestrobackend.security.SecurityUtils;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Comments on a post. All reads/writes are tenant-scoped by the filter + listener. */
@Service
public class PostCommentService {

    private final PostCommentRepository postCommentRepository;

    public PostCommentService(PostCommentRepository postCommentRepository) {
        this.postCommentRepository = postCommentRepository;
    }

    public List<PostComment> listByPost(String postId) {
        return postCommentRepository.findByPostIdOrderByCreatedAtAsc(postId);
    }

    @Transactional
    public PostComment add(PostComment comment) {
        comment.setId(null); // ensure insert; societyId auto-stamped by the tenant listener
        comment.setAuthorUserId(SecurityUtils.getCurrentUserId());
        return postCommentRepository.save(comment);
    }

    @Transactional
    public void delete(String id) {
        PostComment existing = postCommentRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Comment not found: " + id));
        postCommentRepository.delete(existing);
    }
}
