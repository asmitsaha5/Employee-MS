package com.employeems.leave;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface LeaveRepository extends JpaRepository<LeaveRequest, Long> {

    List<LeaveRequest> findByEmployeeIdOrderByStartDateDesc(Long employeeId);

    @Query("SELECT COUNT(l) > 0 FROM LeaveRequest l WHERE l.employeeId = :employeeId " +
           "AND l.status <> 'REJECTED' " +
           "AND l.startDate <= :endDate AND l.endDate >= :startDate")
    boolean hasOverlappingLeave(
        @Param("employeeId") Long employeeId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );
}
