package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.Voucher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface VoucherRepository extends JpaRepository<Voucher, String> {

    Optional<Voucher> findFirstBySocietyIdAndSourceAndSourceIdAndStatus(String societyId, Voucher.Source source, String sourceId, Voucher.Status status);

    List<Voucher> findBySocietyIdAndSourceAndStatus(String societyId, Voucher.Source source, Voucher.Status status);

    long countBySocietyIdAndTypeAndStatusAndDateBetween(String societyId, Voucher.Type type, Voucher.Status status, LocalDate from, LocalDate to);

    @Query("""
            select v from Voucher v where v.societyId = :societyId and v.date between :from and :to
              and (:type is null or v.type = :type)
              and (:includeCancelled = true or v.status = com.example.metermestrobackend.finance.model.Voucher.Status.POSTED)
              and (:q is null or lower(v.number) like :q or lower(v.narration) like :q or lower(v.reference) like :q)
            order by v.date desc, v.createdAt desc""")
    Page<Voucher> search(@Param("societyId") String societyId, @Param("from") LocalDate from, @Param("to") LocalDate to,
                         @Param("type") Voucher.Type type, @Param("includeCancelled") boolean includeCancelled,
                         @Param("q") String q, Pageable pageable);
}
