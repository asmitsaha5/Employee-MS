package com.employeems.profile;

import com.employeems.employee.EmployeeService;
import com.employeems.user.AppUser;
import com.employeems.user.Role;
import com.employeems.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final UserRepository users;
    private final EmployeeService employees;

    public ProfileController(UserRepository users, EmployeeService employees) {
        this.users = users;
        this.employees = employees;
    }

    @GetMapping
    public Map<String, Object> get(Authentication auth) {
        AppUser u = users.findByEmail(auth.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        return view(u);
    }

    @PutMapping
    @Transactional
    public Map<String, Object> update(@RequestBody Map<String, String> body, Authentication auth) {
        AppUser u = users.findByEmail(auth.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if (body.containsKey("fullName") && body.get("fullName") != null && !body.get("fullName").isBlank()) {
            u.setFullName(body.get("fullName").trim());
        }
        if (body.containsKey("phone")) {
            u.setPhone(body.get("phone"));
        }
        // Only admins can change department via profile; employees must request departmental transfer
        if (body.containsKey("department") && u.getRole() == Role.ADMIN) {
            u.setDepartment(body.get("department"));
        }

        u = users.save(u);
        employees.syncUserProfile(u);
        return view(u);
    }

    private Map<String, Object> view(AppUser u) {
        return Map.of(
            "id", u.getId(),
            "email", u.getEmail(),
            "fullName", u.getFullName(),
            "phone", u.getPhone() == null ? "" : u.getPhone(),
            "department", u.getDepartment() == null ? "" : u.getDepartment(),
            "role", u.getRole().name()
        );
    }
}
