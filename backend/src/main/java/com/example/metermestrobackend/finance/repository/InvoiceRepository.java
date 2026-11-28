package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface InvoiceRepository extends JpaRepository<Invoice, String> {
    List<Invoice> findBySocietyIdOrderByDateDescCreatedAtDesc(String societyId);
    List<Invoice> findBySocietyIdAndDateBetweenOrderByDateDesc(String societyId, LocalDate from, LocalDate to);
    List<Invoice> findBySocietyIdAndStatusIn(String societyId, List<Invoice.Status> statuses);
}
