package com.employeems.settings;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class SettingsService {

    private final SettingsRepository repo;

    public SettingsService(SettingsRepository repo) {
        this.repo = repo;
    }

    public UserSetting get(String email) {
        return repo.findByEmail(email).orElseGet(() -> {
            UserSetting s = new UserSetting();
            s.setEmail(email);
            return repo.save(s);
        });
    }

    @Transactional
    public UserSetting update(String email, Map<String, Boolean> body) {
        UserSetting s = get(email);
        if (body.containsKey("emailAlerts")) s.setEmailAlerts(body.get("emailAlerts"));
        if (body.containsKey("leaveAlerts")) s.setLeaveAlerts(body.get("leaveAlerts"));
        if (body.containsKey("salaryAlerts")) s.setSalaryAlerts(body.get("salaryAlerts"));
        if (body.containsKey("compact")) s.setCompact(body.get("compact"));
        if (body.containsKey("darkMode")) s.setDarkMode(body.get("darkMode"));
        return repo.save(s);
    }
}
