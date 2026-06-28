package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Post;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PostRepository extends JpaRepository<Post, String> {

    // Reads are auto-scoped to the current society by the tenant filter.
    List<Post> findByChannelIdOrderByPinnedDescCreatedAtDesc(String channelId);
}
