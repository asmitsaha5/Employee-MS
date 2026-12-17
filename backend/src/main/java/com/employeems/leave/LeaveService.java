package com.employeems.leave;

import com.employeems.employee.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class LeaveService {

    private final LeaveRepository repo;
    private final EmployeeRepository employees;

    public LeaveService(LeaveRepository repo, EmployeeRepository employees) {
        this.repo = repo;
        this.employees = employees;
    }

    public List<LeaveRequest> all() {
        return repo.findAll();
    }

    public List<LeaveRequest> forEmployee(Long employeeId) {
        return repo.findByEmployeeIdOrderByStartDateDesc(employeeId);
    }

    @Transactional
    public LeaveRequest create(LeaveRequest r, Long employeeId) {
        if (r.getStartDate() == null || r.getEndDate() == null) {
            throw new IllegalArgumentException("Start date and end date are required");
        }
        if (r.getLeaveType() == null || r.getLeaveType().isBlank()) {
            throw new IllegalArgumentException("Leave type is required");
        }
        if (r.getStartDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Start date cannot be in the past");
        }
        if (r.getEndDate().isBefore(r.getStartDate())) {
            throw new IllegalArgumentException("End date must be on or after start date");
        }
        if (repo.hasOverlappingLeave(employeeId, r.getStartDate(), r.getEndDate())) {
            throw new IllegalStateException("You already have an existing pending or approved leave request overlapping these dates");
        }

        r.setEmployeeId(employeeId);
        r.setStatus("PENDING");
        r.setReviewedBy(null);
        r.setReviewedAt(null);
        return repo.save(r);
    }

    @Transactional
    public LeaveRequest review(Long id, String status, String reviewer) {
        LeaveRequest r = repo.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Leave request not found with id: " + id));

        if (!"PENDING".equalsIgnoreCase(r.getStatus())) {
            throw new IllegalStateException("Request already reviewed");
        }

        String normalizedStatus = status.toUpperCase();
        r.setStatus(normalizedStatus);
        r.setReviewedBy(reviewer);
        r.setReviewedAt(LocalDateTime.now());

        if ("APPROVED".equals(normalizedStatus)) {
            LocalDate today = LocalDate.now();
            if (!today.isBefore(r.getStartDate()) && !today.isAfter(r.getEndDate())) {
                employees.findById(r.getEmployeeId()).ifPresent(emp -> {
                    emp.setStatus("On Leave");
                    employees.save(emp);
                });
            }
        }

        return repo.save(r);
    }
}
