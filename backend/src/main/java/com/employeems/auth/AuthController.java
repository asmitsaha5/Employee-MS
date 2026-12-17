package com.employeems.auth;

import com.employeems.employee.EmployeeService;
import com.employeems.security.JwtService;
import com.employeems.user.AppUser;
import com.employeems.user.Role;
import com.employeems.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final EmployeeService employees;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt, EmployeeService employees) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.employees = employees;
    }

    public record RegisterRequest(
        @NotBlank(message = "Full name is required") String fullName,
        @Email(message = "Valid email is required") @NotBlank(message = "Email is required") String email,
        @NotBlank(message = "Password is required") @Size(min = 8, message = "Password must be at least 8 characters") String password,
        String phone,
        String department
    ) {}

    public record LoginRequest(
        @Email(message = "Valid email is required") @NotBlank(message = "Email is required") String email,
        @NotBlank(message = "Password is required") String password
    ) {}

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> register(@Valid @RequestBody RegisterRequest r) {
        String normalizedEmail = r.email().toLowerCase().trim();
        if (users.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email address already exists");
        }

        AppUser u = new AppUser();
        u.setFullName(r.fullName().trim());
        u.setEmail(normalizedEmail);
        u.setPassword(encoder.encode(r.password()));
        u.setPhone(r.phone() != null ? r.phone().trim() : null);
        u.setDepartment(r.department() != null ? r.department().trim() : "General");
        u.setRole(Role.EMPLOYEE);
        users.save(u);

        employees.ensureLinkedProfile(u);

        return Map.of(
            "message", "Registered successfully",
            "email", u.getEmail(),
            "role", u.getRole().name()
        );
    }

    @PostMapping("/login")
    @Transactional
    public Map<String, Object> login(@Valid @RequestBody LoginRequest r) {
        String normalizedEmail = r.email().toLowerCase().trim();
        AppUser u = users.findByEmail(normalizedEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        if (!encoder.matches(r.password(), u.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        employees.ensureLinkedProfile(u);

        return Map.of(
            "token", jwt.generate(u.getEmail(), u.getRole().name()),
            "tokenType", "Bearer",
            "user", Map.of(
                "id", u.getId(),
                "email", u.getEmail(),
                "fullName", u.getFullName(),
                "role", u.getRole().name()
            )
        );
    }
}
