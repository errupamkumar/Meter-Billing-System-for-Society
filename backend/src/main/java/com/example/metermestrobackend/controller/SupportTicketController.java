package com.example.metermestrobackend.controller;

import com.example.metermestrobackend.dto.*;
import com.example.metermestrobackend.model.SupportTicket;
import com.example.metermestrobackend.service.SupportTicketService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/support-tickets")
public class SupportTicketController {

    private static final Logger log = LoggerFactory.getLogger(SupportTicketController.class);

    @Autowired
    private SupportTicketService supportTicketService;

    // Endpoint for residents to create a new ticket
    @PostMapping
    @PreAuthorize("hasRole('RESIDENT')")
    public ResponseEntity<SupportTicketDto> createTicket(@Valid @RequestBody CreateSupportTicketDto createDto, Authentication authentication) {
        log.info("POST /api/support-tickets called by resident: {}", authentication.getName());
        SupportTicketDto createdTicket = supportTicketService.createTicket(createDto, authentication.getName());
        return new ResponseEntity<>(createdTicket, HttpStatus.CREATED);
    }

    // Endpoint for residents to view their own tickets
    @GetMapping("/my-tickets")
    @PreAuthorize("hasRole('RESIDENT')")
    public ResponseEntity<Page<SupportTicketDto>> getMyTickets(Authentication authentication, Pageable pageable) {
        log.info("GET /api/support-tickets/my-tickets called by resident: {}", authentication.getName());
        Page<SupportTicketDto> tickets = supportTicketService.getTicketsForResident(authentication.getName(), pageable);
        return ResponseEntity.ok(tickets);
    }

    // Endpoint for staff/admin to view all tickets (with filtering)
    @GetMapping
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<Page<SupportTicketDto>> getAllTickets(
            Pageable pageable,
            @RequestParam(required = false) SupportTicket.TicketStatus status,
            @RequestParam(required = false) String residentName,
            @RequestParam(required = false) String assignedStaffName,
            Authentication authentication) {
        log.info("GET /api/support-tickets called by user: {}, with filters - status: {}, resident: {}, staff: {}",
                authentication.getName(), status, residentName, assignedStaffName);
        Page<SupportTicketDto> tickets = supportTicketService.getAllTickets(pageable, status, residentName, assignedStaffName);
        return ResponseEntity.ok(tickets);
    }

    // Endpoint for any authenticated user (resident or staff) to view a specific ticket
    // Service layer will handle authorization (resident can only see their own)
    @GetMapping("/{ticketId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<SupportTicketDto> getTicketById(@PathVariable String ticketId, Authentication authentication) {
        log.info("GET /api/support-tickets/{} called by user: {}", ticketId, authentication.getName());
        SupportTicketDto ticket = supportTicketService.getTicketById(ticketId, authentication.getName());
        return ResponseEntity.ok(ticket);
    }

    // Endpoint for resident or staff to add a comment to a ticket
    @PostMapping("/{ticketId}/comments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<SupportTicketDto> addComment(
            @PathVariable String ticketId,
            @Valid @RequestBody CreateSupportTicketCommentDto commentDto,
            Authentication authentication) {
        log.info("POST /api/support-tickets/{}/comments called by user: {}", ticketId, authentication.getName());
        SupportTicketDto updatedTicket = supportTicketService.addCommentToTicket(ticketId, commentDto, authentication.getName());
        return ResponseEntity.ok(updatedTicket);
    }

    // Endpoint for staff/admin to update ticket status
    @PutMapping("/{ticketId}/status")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<SupportTicketDto> updateTicketStatus(
            @PathVariable String ticketId,
            @Valid @RequestBody UpdateSupportTicketStatusDto statusDto,
            Authentication authentication) {
        log.info("PUT /api/support-tickets/{}/status called by user: {}", ticketId, authentication.getName());
        SupportTicketDto updatedTicket = supportTicketService.updateTicketStatus(ticketId, statusDto, authentication.getName());
        return ResponseEntity.ok(updatedTicket);
    }

    // Endpoint for admin to assign a ticket to a staff member
    @PutMapping("/{ticketId}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SupportTicketDto> assignTicket(
            @PathVariable String ticketId,
            @Valid @RequestBody AssignSupportTicketDto assignDto,
            Authentication authentication) {
        log.info("PUT /api/support-tickets/{}/assign called by admin: {}", ticketId, authentication.getName());
        SupportTicketDto updatedTicket = supportTicketService.assignTicket(ticketId, assignDto, authentication.getName());
        return ResponseEntity.ok(updatedTicket);
    }
}
