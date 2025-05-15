package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.*;
import com.example.metermestrobackend.mapper.SupportTicketCommentMapper;
import com.example.metermestrobackend.mapper.SupportTicketMapper;
import com.example.metermestrobackend.model.SupportTicket;
import com.example.metermestrobackend.model.SupportTicketComment;
import com.example.metermestrobackend.model.User;
import com.example.metermestrobackend.repository.SupportTicketCommentRepository;
import com.example.metermestrobackend.repository.SupportTicketRepository;
import com.example.metermestrobackend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;

@Service
public class SupportTicketService {

    private static final Logger log = LoggerFactory.getLogger(SupportTicketService.class);

    @Autowired
    private SupportTicketRepository supportTicketRepository;

    @Autowired
    private SupportTicketCommentRepository supportTicketCommentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SupportTicketMapper supportTicketMapper;

    @Autowired
    private SupportTicketCommentMapper supportTicketCommentMapper;

    @Transactional
    public SupportTicketDto createTicket(CreateSupportTicketDto createDto, String residentEmail) {
        User resident = userRepository.findByEmail(residentEmail)
                .orElseThrow(() -> new EntityNotFoundException("Resident not found with email: " + residentEmail));

        if (resident.getRole() != User.Role.RESIDENT) {
            throw new AccessDeniedException("Only residents can create support tickets.");
        }

        SupportTicket ticket = supportTicketMapper.fromCreateDto(createDto);
        ticket.setResident(resident);
        // Optionally, auto-assign to a default queue or staff member based on category
        SupportTicket savedTicket = supportTicketRepository.save(ticket);
        log.info("Support ticket created with ID: {} by resident: {}", savedTicket.getId(), residentEmail);
        return supportTicketMapper.toDto(savedTicket);
    }

    @Transactional(readOnly = true)
    public Page<SupportTicketDto> getTicketsForResident(String residentEmail, Pageable pageable) {
        User resident = userRepository.findByEmail(residentEmail)
                .orElseThrow(() -> new EntityNotFoundException("Resident not found with email: " + residentEmail));
        return supportTicketRepository.findByResident(resident, pageable)
                .map(supportTicketMapper::toDto);
    }

    @Transactional(readOnly = true)
    public Page<SupportTicketDto> getAllTickets(Pageable pageable, SupportTicket.TicketStatus status, String residentName, String assignedStaffName) {
        // For Admin/Staff to view all tickets, potentially filtered
        Specification<SupportTicket> spec = (root, query, cb) -> {
            // query.orderBy(cb.desc(root.get("updatedAt"))); // Default sort
            if (status != null) {
                return cb.equal(root.get("status"), status);
            }
            if (StringUtils.hasText(residentName)) {
                return cb.like(cb.lower(root.get("resident").get("name")), "%" + residentName.toLowerCase() + "%");
            }
            if (StringUtils.hasText(assignedStaffName)) {
                return cb.like(cb.lower(root.get("assignedStaff").get("name")), "%" + assignedStaffName.toLowerCase() + "%");
            }
            return cb.conjunction(); // No filter, return all
        };
        return supportTicketRepository.findAll(spec, pageable).map(supportTicketMapper::toDto);
    }

    @Transactional(readOnly = true)
    public SupportTicketDto getTicketById(String ticketId, String userEmail) {
        SupportTicket ticket = supportTicketRepository.findById(ticketId)
                .orElseThrow(() -> new EntityNotFoundException("Support Ticket not found with ID: " + ticketId));
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + userEmail));

        // Security check: Resident can only view their own tickets. Staff/Admin can view any.
        if (currentUser.getRole() == User.Role.RESIDENT && !ticket.getResident().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You do not have permission to view this ticket.");
        }
        return supportTicketMapper.toDto(ticket);
    }

    @Transactional
    public SupportTicketDto addCommentToTicket(String ticketId, CreateSupportTicketCommentDto commentDto, String commenterEmail) {
        SupportTicket ticket = supportTicketRepository.findById(ticketId)
                .orElseThrow(() -> new EntityNotFoundException("Support Ticket not found with ID: " + ticketId));
        User commenter = userRepository.findByEmail(commenterEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + commenterEmail));

        // Security check (similar to getTicketById)
        if (commenter.getRole() == User.Role.RESIDENT && !ticket.getResident().getId().equals(commenter.getId())) {
            throw new AccessDeniedException("You do not have permission to comment on this ticket.");
        }

        SupportTicketComment comment = supportTicketCommentMapper.fromCreateDto(commentDto);
        comment.setSupportTicket(ticket);
        comment.setCommenter(commenter);
        supportTicketCommentRepository.save(comment);

        // If a resident comments, and ticket was RESOLVED, re-open it? (Business logic)
        if (commenter.getRole() == User.Role.RESIDENT && ticket.getStatus() == SupportTicket.TicketStatus.RESOLVED) {
            ticket.setStatus(SupportTicket.TicketStatus.OPEN);
            log.info("Ticket {} re-opened by resident comment.", ticketId);
        }
        ticket.setUpdatedAt(LocalDateTime.now()); // Manually update if not using @UpdateTimestamp on comments relation
        SupportTicket updatedTicket = supportTicketRepository.save(ticket);

        log.info("Comment added to ticket ID: {} by user: {}", ticketId, commenterEmail);
        return supportTicketMapper.toDto(updatedTicket);
    }

    @Transactional
    public SupportTicketDto updateTicketStatus(String ticketId, UpdateSupportTicketStatusDto statusDto, String staffEmail) {
        SupportTicket ticket = supportTicketRepository.findById(ticketId)
                .orElseThrow(() -> new EntityNotFoundException("Support Ticket not found with ID: " + ticketId));
        // User staffUser = userRepository.findByEmail(staffEmail)
        //         .orElseThrow(() -> new EntityNotFoundException("Staff user not found with email: " + staffEmail));
        // if (staffUser.getRole() != User.Role.STAFF && staffUser.getRole() != User.Role.ADMIN) {
        //     throw new AccessDeniedException("Only staff or admin can update ticket status.");
        // }

        ticket.setStatus(statusDto.getStatus());
        if (statusDto.getStatus() == SupportTicket.TicketStatus.RESOLVED || statusDto.getStatus() == SupportTicket.TicketStatus.CLOSED) {
            ticket.setResolvedAt(LocalDateTime.now());
        } else {
            ticket.setResolvedAt(null);
        }
        SupportTicket updatedTicket = supportTicketRepository.save(ticket);
        log.info("Support ticket ID: {} status updated to {} by staff: {}", ticketId, statusDto.getStatus(), staffEmail);
        return supportTicketMapper.toDto(updatedTicket);
    }

    @Transactional
    public SupportTicketDto assignTicket(String ticketId, AssignSupportTicketDto assignDto, String adminEmail) {
        SupportTicket ticket = supportTicketRepository.findById(ticketId)
                .orElseThrow(() -> new EntityNotFoundException("Support Ticket not found with ID: " + ticketId));
        User staffToAssign = userRepository.findById(assignDto.getStaffUserId())
                .orElseThrow(() -> new EntityNotFoundException("Staff user to assign not found with ID: " + assignDto.getStaffUserId()));

        if (staffToAssign.getRole() != User.Role.STAFF && staffToAssign.getRole() != User.Role.ADMIN) {
            throw new IllegalArgumentException("Cannot assign ticket to a non-staff/admin user.");
        }

        ticket.setAssignedStaff(staffToAssign);
        SupportTicket updatedTicket = supportTicketRepository.save(ticket);
        log.info("Support ticket ID: {} assigned to staff: {} by admin: {}", ticketId, staffToAssign.getEmail(), adminEmail);
        return supportTicketMapper.toDto(updatedTicket);
    }
}
