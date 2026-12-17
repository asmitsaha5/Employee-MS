package com.employeems.settings;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService service;

    public SettingsController(SettingsService service) {
        this.service = service;
    }

    @GetMapping
    public UserSetting get(Authentication auth) {
        return service.get(auth.getName());
    }

    @PutMapping
    public UserSetting update(@RequestBody Map<String, Boolean> body, Authentication auth) {
        return service.update(auth.getName(), body);
    }
}
