package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.VoucherLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface VoucherLineRepository extends JpaRepository<VoucherLine, String> {

    /** Debit and credit totals per account for posted vouchers dated within [from, to]. */
    @Query("""
            select l.account.id as accountId, coalesce(sum(l.debit), 0) as debit, coalesce(sum(l.credit), 0) as credit
            from VoucherLine l join l.voucher v
            where l.societyId = :societyId and v.status = com.example.metermestrobackend.finance.model.Voucher.Status.POSTED
              and v.date between :from and :to
            group by l.account.id""")
    List<AccountTotals> totalsByAccount(@Param("societyId") String societyId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** Posted lines (with their voucher) in a date range, oldest first. */
    @Query("""
            select l from VoucherLine l join fetch l.voucher v
            where l.societyId = :societyId and v.status = com.example.metermestrobackend.finance.model.Voucher.Status.POSTED
              and v.date between :from and :to
            order by v.date asc, v.createdAt asc, l.lineOrder asc""")
    List<VoucherLine> postedLines(@Param("societyId") String societyId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
            select l from VoucherLine l join fetch l.voucher v
            where l.societyId = :societyId and l.account.id = :accountId
              and v.status = com.example.metermestrobackend.finance.model.Voucher.Status.POSTED
              and v.date between :from and :to
            order by v.date asc, v.createdAt asc, l.lineOrder asc""")
    List<VoucherLine> accountLines(@Param("societyId") String societyId, @Param("accountId") String accountId,
                                   @Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("select count(l) from VoucherLine l where l.societyId = :societyId and l.account.id = :accountId")
    long countByAccount(@Param("societyId") String societyId, @Param("accountId") String accountId);

    interface AccountTotals {
        String getAccountId();
        BigDecimal getDebit();
        BigDecimal getCredit();
    }
}
