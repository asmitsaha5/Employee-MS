package com.employeems.settings;

import jakarta.persistence.*;

@Entity
@Table(name = "user_settings", indexes = {
    @Index(name = "idx_settings_email", columnList = "email")
})
public class UserSetting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    private boolean emailAlerts = true;
    private boolean leaveAlerts = true;
    private boolean salaryAlerts = true;
    private boolean compact = false;
    private boolean darkMode = false;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public boolean isEmailAlerts() { return emailAlerts; }
    public void setEmailAlerts(boolean emailAlerts) { this.emailAlerts = emailAlerts; }

    public boolean isLeaveAlerts() { return leaveAlerts; }
    public void setLeaveAlerts(boolean leaveAlerts) { this.leaveAlerts = leaveAlerts; }

    public boolean isSalaryAlerts() { return salaryAlerts; }
    public void setSalaryAlerts(boolean salaryAlerts) { this.salaryAlerts = salaryAlerts; }

    public boolean isCompact() { return compact; }
    public void setCompact(boolean compact) { this.compact = compact; }

    public boolean isDarkMode() { return darkMode; }
    public void setDarkMode(boolean darkMode) { this.darkMode = darkMode; }
}
