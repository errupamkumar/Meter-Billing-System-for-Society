package com.example.metermestrobackend.repository;

import com.example.metermestrobackend.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, String>, JpaSpecificationExecutor<Payment> {
    List<Payment> findByBillIdOrderByPaymentDateDesc(String billId);
    List<Payment> findByUserIdOrderByPaymentDateDesc(String userId);
    List<Payment> findByTransactionId(String transactionId);
}
