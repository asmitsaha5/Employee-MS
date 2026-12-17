package com.employeems.salary;

import com.employeems.employee.Employee;
import com.employeems.employee.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SalaryService {

    private final SalaryRepository repo;
    private final EmployeeRepository employees;

    public SalaryService(SalaryRepository repo, EmployeeRepository employees) {
        this.repo = repo;
        this.employees = employees;
    }

    public List<SalaryRequest> all() {
        return repo.findAll();
    }

    @Transactional
    public SalaryRequest create(SalaryRequest r) {
        if (r.getEmployeeId() == null) {
            throw new IllegalArgumentException("Employee ID is required");
        }
        Employee emp = employees.findById(r.getEmployeeId())
            .orElseThrow(() -> new IllegalArgumentException("Employee not found with id: " + r.getEmployeeId()));

        if (r.getCurrentSalary() <= 0 && emp.getSalary() != null) {
            r.setCurrentSalary(emp.getSalary());
        }

        if (r.getRequestedSalary() <= 0 || r.getCurrentSalary() < 0) {
            throw new IllegalArgumentException("Salary amounts must be positive");
        }
        if (Double.compare(r.getRequestedSalary(), r.getCurrentSalary()) == 0) {
            throw new IllegalArgumentException("Requested salary must differ from current salary");
        }

        r.setStatus("PENDING");
        r.setReviewedBy(null);
        r.setReviewedAt(null);
        return repo.save(r);
    }

    @Transactional
    public SalaryRequest review(Long id, String status, String reviewer) {
        SalaryRequest r = repo.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Salary request not found with id: " + id));

        if (!"PENDING".equalsIgnoreCase(r.getStatus())) {
            throw new IllegalStateException("Request already reviewed");
        }

        r.setStatus(status.toUpperCase());
        r.setReviewedBy(reviewer);
        r.setReviewedAt(LocalDateTime.now());

        if ("APPROVED".equalsIgnoreCase(status)) {
            Employee emp = employees.findById(r.getEmployeeId())
                .orElseThrow(() -> new IllegalStateException("Associated employee not found with id: " + r.getEmployeeId()));
            emp.setSalary(r.getRequestedSalary());
            employees.save(emp);
        }

        return repo.save(r);
    }
}
