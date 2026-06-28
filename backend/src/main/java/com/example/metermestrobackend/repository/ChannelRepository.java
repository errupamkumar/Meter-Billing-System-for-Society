package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Channel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ChannelRepository extends JpaRepository<Channel, String> {

    // Reads are auto-scoped to the current society by the tenant filter.
}
