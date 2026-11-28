package com.example.metermestrobackend.finance.model;

import com.example.metermestrobackend.tenancy.TenantEntityListener;
import com.example.metermestrobackend.tenancy.TenantOwned;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Filter;

/** A customer (invoiced) or vendor (expenses paid to), or both. */
@Entity
@Table(name = "fin_party")
@Data
@NoArgsConstructor
@EntityListeners(TenantEntityListener.class)
@Filter(name = "tenantFilter", condition = "society_id = :societyId")
public class Party implements TenantOwned {

    public enum Type { CUSTOMER, VENDOR, BOTH }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "society_id")
    private String societyId;

    @Column(nullable = false, length = 160)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "party_type", nullable = false, length = 20)
    private Type type = Type.CUSTOMER;

    @Column(length = 20)
    private String gstin;

    @Column(length = 160)
    private String email;

    @Column(length = 30)
    private String phone;

    @Column(length = 500)
    private String address;

    /** Optional link to a resident account (invoicing a resident for extra services). */
    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(nullable = false)
    private boolean active = true;
}
