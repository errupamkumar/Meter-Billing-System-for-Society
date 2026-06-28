package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.PostComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PostCommentRepository extends JpaRepository<PostComment, String> {

    // Reads are auto-scoped to the current society by the tenant filter.
    List<PostComment> findByPostIdOrderByCreatedAtAsc(String postId);
}
