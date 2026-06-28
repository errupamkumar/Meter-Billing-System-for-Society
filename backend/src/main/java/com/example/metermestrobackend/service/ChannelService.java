package com.example.metermestrobackend.service;

import com.example.metermestrobackend.model.Channel;
import com.example.metermestrobackend.repository.ChannelRepository;
import com.example.metermestrobackend.security.SecurityUtils;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** CRUD for a society's social channels. All reads/writes are tenant-scoped by the filter + listener. */
@Service
public class ChannelService {

    private final ChannelRepository channelRepository;

    public ChannelService(ChannelRepository channelRepository) {
        this.channelRepository = channelRepository;
    }

    public List<Channel> listAll() {
        return channelRepository.findAll();
    }

    public Channel get(String id) {
        return channelRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Channel not found: " + id));
    }

    @Transactional
    public Channel create(Channel channel) {
        channel.setId(null); // ensure insert; societyId auto-stamped by the tenant listener
        channel.setCreatedByUserId(SecurityUtils.getCurrentUserId());
        return channelRepository.save(channel);
    }

    @Transactional
    public Channel update(String id, Channel incoming) {
        Channel existing = get(id);
        existing.setName(incoming.getName());
        existing.setDescription(incoming.getDescription());
        existing.setType(incoming.getType());
        return channelRepository.save(existing);
    }

    @Transactional
    public void delete(String id) {
        channelRepository.delete(get(id));
    }
}
