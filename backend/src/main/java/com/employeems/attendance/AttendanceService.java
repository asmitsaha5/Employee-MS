package com.employeems.attendance;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class AttendanceService {

    private final AttendanceRepository repo;

    public AttendanceService(AttendanceRepository repo) {
        this.repo = repo;
    }

    public List<AttendanceRecord> today() {
        return repo.findByWorkDate(LocalDate.now());
    }

    public Optional<AttendanceRecord> mine(Long employeeId) {
        return repo.findByEmployeeIdAndWorkDate(employeeId, LocalDate.now());
    }

    public List<AttendanceRecord> history(Long employeeId) {
        return repo.findByEmployeeIdOrderByWorkDateDesc(employeeId);
    }

    public List<AttendanceRecord> range(LocalDate from, LocalDate to) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(30) : from;
        return repo.findByWorkDateBetweenOrderByWorkDateDesc(start, end);
    }

    @Transactional
    public AttendanceRecord checkIn(Long employeeId) {
        LocalDate today = LocalDate.now();
        AttendanceRecord record = repo.findByEmployeeIdAndWorkDate(employeeId, today)
            .orElseGet(() -> {
                AttendanceRecord n = new AttendanceRecord();
                n.setEmployeeId(employeeId);
                n.setWorkDate(today);
                return n;
            });

        if (record.getCheckIn() != null) {
            throw new IllegalStateException("Already checked in today at " + record.getCheckIn().toLocalTime());
        }

        record.setCheckIn(LocalDateTime.now());
        record.setStatus("PRESENT");
        return repo.save(record);
    }

    @Transactional
    public AttendanceRecord checkOut(Long employeeId) {
        LocalDate today = LocalDate.now();
        AttendanceRecord record = repo.findByEmployeeIdAndWorkDate(employeeId, today)
            .orElseThrow(() -> new IllegalArgumentException("Cannot check out without checking in first"));

        if (record.getCheckOut() != null) {
            throw new IllegalStateException("Already checked out today at " + record.getCheckOut().toLocalTime());
        }

        record.setCheckOut(LocalDateTime.now());
        return repo.save(record);
    }
}
