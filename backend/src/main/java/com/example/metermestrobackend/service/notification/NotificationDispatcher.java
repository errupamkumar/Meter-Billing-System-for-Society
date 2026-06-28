package com.example.metermestrobackend.service.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Routes a {@link NotificationMessage} to the requested {@link NotificationChannel channels}.
 * All {@link ChannelSender} beans are discovered automatically, so adding a channel (or a real
 * provider implementation) requires no change here. This is the single entry point that callers
 * (billing, bookings, social, emergency broadcast) use to notify users across channels.
 */
@Service
public class NotificationDispatcher {

    private static final Logger log = LoggerFactory.getLogger(NotificationDispatcher.class);

    private final Map<NotificationChannel, ChannelSender> senders = new EnumMap<>(NotificationChannel.class);
    private final ChannelPreferenceService preferenceService;

    public NotificationDispatcher(List<ChannelSender> channelSenders, ChannelPreferenceService preferenceService) {
        for (ChannelSender sender : channelSenders) {
            senders.put(sender.channel(), sender);
        }
        this.preferenceService = preferenceService;
    }

    /**
     * Deliver the message over each requested channel that has a registered sender and that the
     * recipient has not opted out of.
     */
    public void dispatch(NotificationMessage message, Set<NotificationChannel> channels) {
        for (NotificationChannel channel : channels) {
            ChannelSender sender = senders.get(channel);
            if (sender == null) {
                log.warn("No sender registered for channel {}; skipping.", channel);
                continue;
            }
            if (!preferenceService.isEnabled(message.userId(), channel)) {
                continue; // recipient opted out of this channel
            }
            try {
                sender.send(message);
            } catch (Exception e) {
                log.error("Failed to deliver via {} to {}: {}", channel, message.userId(), e.getMessage());
            }
        }
    }
}
