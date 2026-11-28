package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.Party;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PartyRepository extends JpaRepository<Party, String> {
    List<Party> findBySocietyIdOrderByNameAsc(String societyId);
}
