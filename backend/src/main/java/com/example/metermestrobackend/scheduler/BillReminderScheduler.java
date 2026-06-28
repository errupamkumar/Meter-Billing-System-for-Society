package com.example.metermestrobackend.scheduler;

import com.example.metermestrobackend.dto.CreateNotificationRequestDto;
import com.example.metermestrobackend.model.*;
import com.example.metermestrobackend.repository.BillRepository;
import com.example.metermestrobackend.repository.UnitResidentRepository;
import com.example.metermestrobackend.service.GlobalSettingsService;
import com.example.metermestrobackend.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.List;

@Component
@EnableScheduling
public class BillReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(BillReminderScheduler.class);
    private static final String SYSTEM_SENDER_EMAIL = "system@metermestro.com"; // Placeholder for system notifications

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private GlobalSettingsService globalSettingsService;

    @Autowired
    private UnitResidentRepository unitResidentRepository;


    /**
     * Scheduled task to send reminders for bills due soon.
     * Runs daily at 9:00 AM server time.
     */
    @Scheduled(cron = "0 0 9 * * ?") // Fire at 9:00 AM every day
    // For testing, you might use: @Scheduled(fixedRate = 60000) // Runs every minute
    public void sendDueDateReminders() {
        log.info("BillReminderScheduler: Starting sendDueDateReminders task.");

        // Runs on a scheduler thread (no request) so there is no TenantContext: use the
        // platform-default reminder window. TODO(Task #4): once Bill carries societyId, resolve
        // the reminder window per society so each society can customize its reminder timing.
        GlobalSettings settings = globalSettingsService.getGlobalSettings(null);
        int reminderDays = settings.getReminderDaysBeforeDueDate();

        if (reminderDays <= 0) {
            log.info("BillReminderScheduler: Due date reminders are disabled (reminderDays <= 0).");
            return;
        }

        LocalDate targetDueDate = LocalDate.now().plusDays(reminderDays);
        log.info("BillReminderScheduler: Checking for bills due on {} ({} days from now).", targetDueDate, reminderDays);

        List<Bill.BillStatus> applicableStatuses = Arrays.asList(
                Bill.BillStatus.GENERATED,
                Bill.BillStatus.SENT,
                Bill.BillStatus.OVERDUE, // Remind for overdue bills too, if due date matches logic
                Bill.BillStatus.PARTIALLY_PAID
        );

        List<Bill> billsDueSoon = billRepository.findByStatusInAndDueDateBetween(applicableStatuses, targetDueDate, targetDueDate);

        if (billsDueSoon.isEmpty()) {
            log.info("BillReminderScheduler: No bills found due on {}.", targetDueDate);
            return;
        }

        log.info("BillReminderScheduler: Found {} bills due on {}. Processing reminders...", billsDueSoon.size(), targetDueDate);

        for (Bill bill : billsDueSoon) {
            try {
                List<UnitResident> residents = unitResidentRepository.findByUnitId(bill.getUnit().getId());
                if (residents.isEmpty()) {
                    log.warn("BillReminderScheduler: No residents found for unit {} (Bill ID: {}). Cannot send reminder.", bill.getUnit().getId(), bill.getId());
                    continue;
                }

                for (UnitResident unitResident : residents) {
                    User residentUser = unitResident.getUser();
                    if (residentUser.getStatus() != User.Status.ACTIVE) {
                        log.debug("BillReminderScheduler: Skipping reminder for inactive user {} (Bill ID: {}).", residentUser.getEmail(), bill.getId());
                        continue;
                    }

                    // Check if a similar reminder was sent recently to avoid duplicates (basic check)
                    // A more robust solution would involve a BillReminderLog table or checking Notification content.
                    // For simplicity, we assume the daily run with specific targetDueDate handles most cases.

                    String title = "Friendly Reminder: Bill Due Soon!";
                    String message = String.format(
                            "Hi %s, your bill #%s for an amount of %.2f is due on %s. Please ensure timely payment.",
                            residentUser.getName(),
                            bill.getBillNumber(),
                            bill.getAmountDue(),
                            bill.getDueDate().format(DateTimeFormatter.ofPattern("MMM dd, yyyy"))
                    );

                    CreateNotificationRequestDto notificationDto = new CreateNotificationRequestDto();
                    notificationDto.setTitle(title);
                    notificationDto.setMessage(message);
                    notificationDto.setTargetType(Notification.TargetType.USER);
                    notificationDto.setTargetUserId(residentUser.getId());

                    // In a real scenario, the sender might be a dedicated system user.
                    // If userRepository.findByEmail(SYSTEM_SENDER_EMAIL) fails, this will throw.
                    // Consider creating a system user or handling this more gracefully.
                    notificationService.sendNotification(notificationDto, SYSTEM_SENDER_EMAIL);
                    log.info("BillReminderScheduler: Sent 'Due Soon' reminder for Bill ID {} to User {}.", bill.getId(), residentUser.getEmail());
                }
            } catch (Exception e) {
                log.error("BillReminderScheduler: Error processing reminder for Bill ID {}: {}", bill.getId(), e.getMessage(), e);
            }
        }
        log.info("BillReminderScheduler: Finished sendDueDateReminders task.");
    }
}
