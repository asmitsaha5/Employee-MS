package com.employeems.attendance;

import com.employeems.employee.EmployeeService;
import com.employeems.user.UserRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService service;
    private final EmployeeService employees;
    private final UserRepository users;

    public AttendanceController(AttendanceService service, EmployeeService employees, UserRepository users) {
        this.service = service;
        this.employees = employees;
        this.users = users;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public List<AttendanceRecord> today(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        if (from != null || to != null) {
            return service.range(from, to);
        }
        return service.today();
    }

    @GetMapping("/mine")
    public Optional<AttendanceRecord> mine(Authentication auth) {
        return service.mine(currentEmployeeId(auth));
    }

    @GetMapping("/mine/history")
    public List<AttendanceRecord> myHistory(Authentication auth) {
        return service.history(currentEmployeeId(auth));
    }

    @PostMapping("/check-in")
    public AttendanceRecord checkIn(Authentication auth) {
        return service.checkIn(currentEmployeeId(auth));
    }

    @PostMapping("/check-out")
    public AttendanceRecord checkOut(Authentication auth) {
        return service.checkOut(currentEmployeeId(auth));
    }

    private Long currentEmployeeId(Authentication auth) {
        var user = users.findByEmail(auth.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        return employees.forUser(user).getId();
    }
}
