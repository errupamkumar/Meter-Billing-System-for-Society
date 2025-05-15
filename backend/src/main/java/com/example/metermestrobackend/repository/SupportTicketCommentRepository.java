package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.SupportTicketComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupportTicketCommentRepository extends JpaRepository<SupportTicketComment, String> {
    List<SupportTicketComment> findBySupportTicketIdOrderByCreatedAtAsc(String supportTicketId);
}
