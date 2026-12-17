package com.employeems.user;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserRepository users;

    public UserController(UserRepository users) {
        this.users = users;
    }

    public record UserDto(Long id, String email, String fullName, String phone, String department, String role) {}

    @GetMapping
    public List<UserDto> list() {
        return users.findAll().stream()
            .map(u -> new UserDto(u.getId(), u.getEmail(), u.getFullName(), u.getPhone(), u.getDepartment(), u.getRole().name()))
            .toList();
    }

    @PatchMapping("/{id}/role")
    public UserDto updateRole(@PathVariable Long id, @RequestBody Map<String, String> body) {
        AppUser user = users.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String roleStr = body.get("role");
        if (roleStr == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role is required");
        }

        try {
            Role newRole = Role.valueOf(roleStr.toUpperCase().trim());
            user.setRole(newRole);
            users.save(user);
            return new UserDto(user.getId(), user.getEmail(), user.getFullName(), user.getPhone(), user.getDepartment(), user.getRole().name());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid role: must be ADMIN, MANAGER, or EMPLOYEE");
        }
    }
}

