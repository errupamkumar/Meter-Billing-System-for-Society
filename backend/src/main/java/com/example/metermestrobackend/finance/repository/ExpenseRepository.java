package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, String> {
    List<Expense> findBySocietyIdOrderByDateDescCreatedAtDesc(String societyId);
    List<Expense> findBySocietyIdAndDateBetweenOrderByDateDesc(String societyId, LocalDate from, LocalDate to);
    List<Expense> findBySocietyIdAndStatusIn(String societyId, List<Expense.Status> statuses);
}
