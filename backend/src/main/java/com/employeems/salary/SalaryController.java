package com.employeems.salary;

import com.employeems.employee.Employee;
import com.employeems.employee.EmployeeService;
import com.employeems.user.AppUser;
import com.employeems.user.Role;
import com.employeems.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/salary-requests")
public class SalaryController {

    private final SalaryService service;
    private final EmployeeService employees;
    private final UserRepository users;

    public SalaryController(SalaryService service, EmployeeService employees, UserRepository users) {
        this.service = service;
        this.employees = employees;
        this.users = users;
    }

    public record CreateSalaryRequest(
        @NotNull(message = "Employee ID is required") Long employeeId,
        @NotNull @PositiveOrZero(message = "Current salary must be positive or zero") Double currentSalary,
        @NotNull @Positive(message = "Requested salary must be greater than zero") Double requestedSalary,
        String reason
    ) {}

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public List<SalaryRequest> all() {
        return service.all();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public SalaryRequest create(@Valid @RequestBody CreateSalaryRequest body, Authentication auth) {
        AppUser currentUser = users.findByEmail(auth.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        Employee currentEmployee = employees.forUser(currentUser);
        // Non-admin managers cannot request raises for themselves
        if (currentUser.getRole() == Role.MANAGER && currentEmployee.getId().equals(body.employeeId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Managers cannot submit a salary increase request for themselves");
        }

        SalaryRequest r = new SalaryRequest();
        r.setEmployeeId(body.employeeId());
        r.setCurrentSalary(body.currentSalary());
        r.setRequestedSalary(body.requestedSalary());
        r.setReason(body.reason());
        r.setRequestedBy(auth.getName());
        return service.create(r);
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public SalaryRequest review(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication auth) {
        String status = body.get("status");
        if (status == null || !List.of("APPROVED", "REJECTED").contains(status.toUpperCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be APPROVED or REJECTED");
        }
        return service.review(id, status.toUpperCase(), auth.getName());
    }
}
