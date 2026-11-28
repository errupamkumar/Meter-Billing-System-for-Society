package com.example.metermestrobackend.finance.repository;

import com.example.metermestrobackend.finance.model.RolePermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RolePermissionRepository extends JpaRepository<RolePermission, String> {
    List<RolePermission> findBySocietyId(String societyId);
    List<RolePermission> findBySocietyIdAndRole(String societyId, String role);
}
