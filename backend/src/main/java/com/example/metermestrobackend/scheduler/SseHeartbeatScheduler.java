package com.example.metermestrobackend.scheduler;

import com.example.metermestrobackend.service.SseNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@EnableScheduling
public class SseHeartbeatScheduler {

    private static final Logger log = LoggerFactory.getLogger(SseHeartbeatScheduler.class);

    @Autowired
    private SseNotificationService sseNotificationService;

    // Send a heartbeat every 25 seconds
    // Cron: second, minute, hour, day of month, month, day(s) of week
    // Example: "*/25 * * * * *" means every 25 seconds
    @Scheduled(fixedRate = 25000) // 25 seconds in milliseconds
    public void sendHeartbeat() {
        log.trace("Scheduler running: Sending SSE heartbeats...");
        sseNotificationService.sendGlobalHeartbeat();
    }
}