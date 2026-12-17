package com.employeems.salary;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import java.time.LocalDateTime;

@Entity
@Table(name = "salary_requests", indexes = {
    @Index(name = "idx_salary_employee_id", columnList = "employee_id"),
    @Index(name = "idx_salary_status", columnList = "status")
})
public class SalaryRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Employee ID is required")
    @Column(name = "employee_id", nullable = false)
    private Long employeeId;

    @Column(name = "requested_by", nullable = false)
    private String requestedBy;

    @PositiveOrZero(message = "Current salary must be positive or zero")
    @Column(name = "current_salary", nullable = false)
    private double currentSalary;

    @Positive(message = "Requested salary must be greater than zero")
    @Column(name = "requested_salary", nullable = false)
    private double requestedSalary;

    private String reason;

    @Column(nullable = false)
    private String status = "PENDING";

    @Column(name = "reviewed_by")
    private String reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Version
    private Long version;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getEmployeeId() { return employeeId; }
    public void setEmployeeId(Long employeeId) { this.employeeId = employeeId; }

    public String getRequestedBy() { return requestedBy; }
    public void setRequestedBy(String requestedBy) { this.requestedBy = requestedBy; }

    public double getCurrentSalary() { return currentSalary; }
    public void setCurrentSalary(double currentSalary) { this.currentSalary = currentSalary; }

    public double getRequestedSalary() { return requestedSalary; }
    public void setRequestedSalary(double requestedSalary) { this.requestedSalary = requestedSalary; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(String reviewedBy) { this.reviewedBy = reviewedBy; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
