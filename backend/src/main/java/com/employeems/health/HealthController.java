package com.employeems.health;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

@RestController
public class HealthController {

    @GetMapping("/")
    public Map<String, Object> root() {
        return Map.of(
            "service", "employee-ms",
            "status", "UP",
            "message", "Employee MS API is running. Access the web dashboard at http://localhost:5173",
            "healthCheck", "/api/health"
        );
    }

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "service", "employee-ms");
    }
}
