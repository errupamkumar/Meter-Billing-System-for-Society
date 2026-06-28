package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.PostReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PostReactionRepository extends JpaRepository<PostReaction, String> {

    // Reads are auto-scoped to the current society by the tenant filter.
    Optional<PostReaction> findByPostIdAndUserId(String postId, String userId);

    long countByPostId(String postId);
}
