package com.employeems.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {

    List<AttendanceRecord> findByWorkDate(LocalDate date);

    Optional<AttendanceRecord> findByEmployeeIdAndWorkDate(Long employeeId, LocalDate date);

    List<AttendanceRecord> findByEmployeeIdOrderByWorkDateDesc(Long employeeId);

    List<AttendanceRecord> findByWorkDateBetweenOrderByWorkDateDesc(LocalDate from, LocalDate to);
}
