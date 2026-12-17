package com.employeems.leave;

import com.employeems.employee.EmployeeService;
import com.employeems.user.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/leaves")
public class LeaveController {

    private final LeaveService service;
    private final EmployeeService employees;
    private final UserRepository users;

    public LeaveController(LeaveService service, EmployeeService employees, UserRepository users) {
        this.service = service;
        this.employees = employees;
        this.users = users;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public List<LeaveRequest> all() {
        return service.all();
    }

    @GetMapping("/mine")
    public List<LeaveRequest> mine(Authentication auth) {
        return service.forEmployee(currentEmployeeId(auth));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveRequest create(@Valid @RequestBody LeaveRequest r, Authentication auth) {
        return service.create(r, currentEmployeeId(auth));
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public LeaveRequest review(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication auth) {
        String status = body.get("status");
        if (status == null || !List.of("APPROVED", "REJECTED").contains(status.toUpperCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be APPROVED or REJECTED");
        }
        return service.review(id, status.toUpperCase(), auth.getName());
    }

    private Long currentEmployeeId(Authentication auth) {
        var user = users.findByEmail(auth.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        return employees.forUser(user).getId();
    }
}
