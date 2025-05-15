package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.SupportTicket;
import com.example.metermestrobackend.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupportTicketRepository extends JpaRepository<SupportTicket, String>, JpaSpecificationExecutor<SupportTicket> {
    Page<SupportTicket> findByResident(User resident, Pageable pageable);
    Page<SupportTicket> findByAssignedStaff(User assignedStaff, Pageable pageable);
    // findAll with Specification for staff to filter by status, etc.
}
