package com.example.metermestrobackend.service;

import com.example.metermestrobackend.dto.CreateNotificationRequestDto;
import com.example.metermestrobackend.dto.NotificationDto;
import com.example.metermestrobackend.mapper.NotificationMapper;
import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.*;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserNotificationStatusRepository userNotificationStatusRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private UnitResidentRepository unitResidentRepository;

    @Autowired
    private BuildingRepository buildingRepository;

    @Autowired
    private HousingComplexRepository housingComplexRepository;


    @Autowired
    private NotificationMapper notificationMapper;

    @Autowired
    private SseNotificationService sseNotificationService; // Inject SSE service

    @Transactional
    public Notification sendNotification(CreateNotificationRequestDto request, String senderEmail) {
        User sender = userRepository.findByEmail(senderEmail)
                .orElseThrow(() -> new EntityNotFoundException("Sender not found with email: " + senderEmail));

        Notification notification = new Notification();
        notification.setTitle(request.getTitle());
        notification.setMessage(request.getMessage());
        notification.setSender(sender);
        notification.setTargetType(request.getTargetType());
        notification.setCreatedAt(LocalDateTime.now()); // Set creation time

        // Set targetId or targetRole based on targetType
        switch (request.getTargetType()) {
            case USER:
                if (request.getTargetUserId() == null) {
                    throw new IllegalArgumentException("Target User ID is required for USER target type.");
                }
                userRepository.findById(request.getTargetUserId())
                        .orElseThrow(() -> new EntityNotFoundException("Target user not found with ID: " + request.getTargetUserId()));
                notification.setTargetId(request.getTargetUserId());
                break;
            case BUILDING:
                if (request.getTargetBuildingId() == null) {
                    throw new IllegalArgumentException("Target Building ID is required for BUILDING target type.");
                }
                buildingRepository.findById(request.getTargetBuildingId())
                        .orElseThrow(() -> new EntityNotFoundException("Target building not found with ID: " + request.getTargetBuildingId()));
                notification.setTargetId(request.getTargetBuildingId());
                break;
            case COMPLEX:
                if (request.getTargetComplexId() == null) {
                    throw new IllegalArgumentException("Target Complex ID is required for COMPLEX target type.");
                }
                housingComplexRepository.findById(request.getTargetComplexId())
                        .orElseThrow(() -> new EntityNotFoundException("Target complex not found with ID: " + request.getTargetComplexId()));
                notification.setTargetId(request.getTargetComplexId());
                break;
            case ROLE:
                if (request.getTargetRole() == null) {
                    throw new IllegalArgumentException("Target Role is required for ROLE target type.");
                }
                notification.setTargetRole(request.getTargetRole());
                break;
            case ALL_RESIDENTS:
            case ALL_STAFF:
            case GLOBAL:
                // No specific targetId needed for these broad types
                break;
            default:
                throw new IllegalArgumentException("Invalid target type: " + request.getTargetType());
        }

        Notification savedNotification = notificationRepository.save(notification);
        log.info("Notification created with ID: {} by sender: {}", savedNotification.getId(), senderEmail);

        // Create UserNotificationStatus entries for recipients
        List<User> recipients = findRecipients(savedNotification);
        if (recipients.isEmpty()) {
            log.warn("No recipients found for notification ID: {}. UserNotificationStatus entries will not be created.", savedNotification.getId());
        } else {
            List<UserNotificationStatus> statuses = new ArrayList<>();
            for (User recipient : recipients) {
                UserNotificationStatus status = new UserNotificationStatus();
                status.setNotification(savedNotification);
                status.setUser(recipient);
                status.setRead(false); // Default to unread
                statuses.add(status);

                // For real-time: Send notification via SSE to this recipient
                // The DTO sent via SSE should contain enough info for the client to display it.
                // It might be simpler to just send the NotificationDto itself.
                // Here we're assuming notificationMapper can map from savedNotification (Notification)
                // and a *new* UserNotificationStatus (even if not yet saved to DB, `isRead` is false).
                // Or, fetch it after saving statuses if ID is needed, but for SSE, a basic DTO is fine.
                UserNotificationStatus tempStatusForDto = new UserNotificationStatus();
                tempStatusForDto.setNotification(savedNotification);
                tempStatusForDto.setUser(recipient);
                tempStatusForDto.setRead(false);
                NotificationDto notificationDtoForSse = notificationMapper.toDto(savedNotification, tempStatusForDto);
                sseNotificationService.sendNotificationToUser(recipient.getEmail(), notificationDtoForSse); // Assuming recipient.getEmail() is their user ID for SSE map
            }
            userNotificationStatusRepository.saveAll(statuses);
            log.info("Created {} UserNotificationStatus entries for notification ID: {}", statuses.size(), savedNotification.getId());
        }


        savedNotification.setSentAt(LocalDateTime.now()); // Mark as sent after processing recipients
        return notificationRepository.save(savedNotification);
    }

    private List<User> findRecipients(Notification notification) {
        List<User> recipients = new ArrayList<>();
        log.debug("Finding recipients for notification ID: {}, Target Type: {}, Target ID: {}, Target Role: {}",
                notification.getId(), notification.getTargetType(), notification.getTargetId(), notification.getTargetRole());

        switch (notification.getTargetType()) {
            case USER:
                userRepository.findById(notification.getTargetId()).ifPresent(recipients::add);
                if (recipients.isEmpty()) {
                    log.warn("No user found for USER target type with ID: {}", notification.getTargetId());
                }
                break;
            case BUILDING:
                if (notification.getTargetId() != null) {
                    buildingRepository.findById(notification.getTargetId()).ifPresent(building -> {
                        log.debug("Found building: {}. Fetching units...", building.getName());
                        List<Unit> unitsInBuilding = building.getUnits();
                        if (unitsInBuilding == null || unitsInBuilding.isEmpty()) {
                            log.warn("Building {} has no units.", building.getId());
                        } else {
                            log.debug("Building {} has {} units. Fetching residents...", building.getId(), unitsInBuilding.size());
                            for (Unit unit : unitsInBuilding) {
                                List<UnitResident> residentsInUnit = unit.getUnitResidents();
                                if (residentsInUnit == null || residentsInUnit.isEmpty()) {
                                    log.trace("Unit {} in building {} has no residents.", unit.getId(), building.getId());
                                } else {
                                    residentsInUnit.forEach(ur -> recipients.add(ur.getUser()));
                                }
                            }
                        }
                    });
                    if (recipients.isEmpty()) {
                        log.warn("No recipients found for BUILDING target type with ID: {}. Building might be empty or associations missing.", notification.getTargetId());
                    }
                } else {
                    log.warn("Target ID is null for BUILDING target type notification ID: {}", notification.getId());
                }
                break;
            case COMPLEX:
                if (notification.getTargetId() != null) {
                    housingComplexRepository.findById(notification.getTargetId()).ifPresent(complex -> {
                        log.debug("Found complex: {}. Fetching buildings...", complex.getName());
                        List<Building> buildingsInComplex = complex.getBuildings();
                        if (buildingsInComplex == null || buildingsInComplex.isEmpty()) {
                            log.warn("Complex {} has no buildings.", complex.getId());
                        } else {
                            log.debug("Complex {} has {} buildings. Fetching units and residents...", complex.getId(), buildingsInComplex.size());
                            for (Building building : buildingsInComplex) {
                                List<Unit> unitsInBuilding = building.getUnits();
                                if (unitsInBuilding == null || unitsInBuilding.isEmpty()) {
                                    log.trace("Building {} in complex {} has no units.", building.getId(), complex.getId());
                                } else {
                                    for (Unit unit : unitsInBuilding) {
                                        List<UnitResident> residentsInUnit = unit.getUnitResidents();
                                        if (residentsInUnit == null || residentsInUnit.isEmpty()) {
                                            log.trace("Unit {} in building {} (complex {}) has no residents.", unit.getId(), building.getId(), complex.getId());
                                        } else {
                                            residentsInUnit.forEach(ur -> recipients.add(ur.getUser()));
                                        }
                                    }
                                }
                            }
                        }
                    });
                    if (recipients.isEmpty()) {
                        log.warn("No recipients found for COMPLEX target type with ID: {}. Complex might be empty or associations missing.", notification.getTargetId());
                    }
                } else {
                    log.warn("Target ID is null for COMPLEX target type notification ID: {}", notification.getId());
                }
                break;
            case ROLE:
                recipients.addAll(userRepository.findByRole(notification.getTargetRole()));
                if (recipients.isEmpty()) {
                    log.warn("No users found for ROLE target type: {}", notification.getTargetRole());
                }
                break;
            case ALL_RESIDENTS:
                recipients.addAll(userRepository.findByRole(User.Role.RESIDENT));
                if (recipients.isEmpty()) {
                    log.warn("No users found for ALL_RESIDENTS target type.");
                }
                break;
            case ALL_STAFF:
                recipients.addAll(userRepository.findByRole(User.Role.STAFF));
                recipients.addAll(userRepository.findByRole(User.Role.ADMIN));
                if (recipients.isEmpty()) {
                    log.warn("No users found for ALL_STAFF target type.");
                }
                break;
            case GLOBAL:
                recipients.addAll(userRepository.findAll());
                if (recipients.isEmpty()) {
                    log.warn("No users found for GLOBAL target type.");
                }
                break;
        }
        List<User> distinctRecipients = recipients.stream().distinct().collect(Collectors.toList());
        log.debug("Found {} distinct recipients for notification ID: {}", distinctRecipients.size(), notification.getId());
        return distinctRecipients;
    }

    @Transactional(readOnly = true)
    public Page<NotificationDto> getNotificationsForUser(String userEmail, Pageable pageable) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + userEmail));

        Sort sort = pageable.getSort();
        List<Sort.Order> newOrders = new ArrayList<>();
        boolean createdAtFound = false;

        for (Sort.Order order : sort) {
            if (order.getProperty().equals("createdAt")) {
                newOrders.add(new Sort.Order(order.getDirection(), "notification.createdAt"));
                createdAtFound = true;
            } else if (order.getProperty().equals("notification.createdAt")){
                newOrders.add(order);
                createdAtFound = true;
            }
            else {
                newOrders.add(order);
            }
        }

        if (!createdAtFound || sort.isUnsorted()) {
            if (newOrders.stream().noneMatch(order -> order.getProperty().equals("notification.createdAt"))) {
                newOrders.add(Sort.Order.desc("notification.createdAt"));
            }
        }

        Pageable newPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(newOrders));

        Page<UserNotificationStatus> userStatuses = userNotificationStatusRepository.findByUser(user, newPageable);

        return userStatuses.map(status -> notificationMapper.toDto(status.getNotification(), status));
    }


    @Transactional
    public boolean markNotificationAsRead(String notificationId, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + userEmail));
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new EntityNotFoundException("Notification not found with ID: " + notificationId));

        Optional<UserNotificationStatus> statusOpt = userNotificationStatusRepository.findByNotificationAndUser(notification, user);
        if (statusOpt.isPresent()) {
            UserNotificationStatus status = statusOpt.get();
            if (!status.isRead()) {
                status.setRead(true);
                status.setReadAt(LocalDateTime.now());
                userNotificationStatusRepository.save(status);
                log.info("Notification ID: {} marked as read for user: {}", notificationId, userEmail);
                return true;
            }
            log.debug("Notification ID: {} was already read by user: {}", notificationId, userEmail);
            return false;
        } else {
            log.warn("UserNotificationStatus not found for Notification ID: {} and User: {}. Cannot mark as read.", notificationId, userEmail);
            return false;
        }
    }

    @Transactional
    public void markAllNotificationsAsRead(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + userEmail));
        int updatedCount = userNotificationStatusRepository.markAllAsReadForUser(user);
        log.info("{} unread notifications marked as read for user: {}", updatedCount, userEmail);
    }

    @Transactional(readOnly = true)
    public long getUnreadNotificationCount(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + userEmail));
        return userNotificationStatusRepository.countByUserAndIsReadFalse(user);
    }
}