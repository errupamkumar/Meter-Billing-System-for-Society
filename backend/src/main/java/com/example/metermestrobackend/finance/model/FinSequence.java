package com.example.metermestrobackend.finance.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

/**
 * Gap-free document counters (one row per society and series, e.g. "JOURNAL" or "INVOICE:26-27"),
 * incremented under a row lock so concurrent postings never reuse a number.
 */
@Entity
@Table(name = "fin_sequence", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id", "series"}))
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class FinSequence implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(nullable = false, length = 60)
    private String series;

    @Column(name = "next_value", nullable = false)
    private long nextValue = 1;
}
