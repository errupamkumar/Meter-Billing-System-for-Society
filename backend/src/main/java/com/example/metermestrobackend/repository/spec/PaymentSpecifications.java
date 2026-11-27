package com.example.metermestrobackend.repository.spec;

import com.example.metermestrobackend.dto.PaymentSearchCriteria;
import com.example.metermestrobackend.model.Payment;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

/**
 * Composable JPA criteria for {@link Payment} searches. Tenant scoping is not done here: the
 * Hibernate {@code tenantFilter} already restricts every Payment read to the caller's society.
 */
public final class PaymentSpecifications {

    private PaymentSpecifications() {
    }

    public static Specification<Payment> matching(PaymentSearchCriteria c) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (hasText(c.userId())) {
                predicates.add(cb.equal(root.get("user").get("id"), c.userId().trim()));
            }
            if (hasText(c.receivedById())) {
                predicates.add(cb.equal(root.get("receivedByUser").get("id"), c.receivedById().trim()));
            }
            if (hasText(c.billId())) {
                predicates.add(cb.equal(root.get("bill").get("id"), c.billId().trim()));
            }
            if (c.startDate() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("paymentDate"), c.startDate()));
            }
            if (c.endDate() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("paymentDate"), c.endDate()));
            }
            if (hasText(c.paymentMode())) {
                predicates.add(cb.equal(root.get("paymentMode"), c.paymentMode().trim()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
