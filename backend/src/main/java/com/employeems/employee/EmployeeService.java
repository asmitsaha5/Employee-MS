package com.employeems.employee;

import com.employeems.user.AppUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EmployeeService {

    private final EmployeeRepository repo;

    public EmployeeService(EmployeeRepository repo) {
        this.repo = repo;
    }

    public List<Employee> all() {
        return repo.findAll();
    }

    public Employee getById(Long id) {
        return repo.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Employee not found with id: " + id));
    }

    @Transactional
    public Employee ensureLinkedProfile(AppUser user) {
        return repo.findByUser_Id(user.getId()).orElseGet(() -> {
            Employee employee = repo.findByEmailIgnoreCase(user.getEmail()).orElseGet(Employee::new);
            if (employee.getUser() != null && !employee.getUser().getId().equals(user.getId())) {
                throw new IllegalStateException("Employee email is already linked to another account");
            }
            if (employee.getId() == null) {
                employee.setName(user.getFullName());
                employee.setEmail(user.getEmail());
                employee.setDepartment(user.getDepartment());
                employee.setJobTitle("Employee");
                employee.setStatus("Active");
                employee.setSalary(30000.0);
            }
            employee.setUser(user);
            return repo.save(employee);
        });
    }

    public Employee forUser(AppUser user) {
        return repo.findByUser_Id(user.getId()).orElseGet(() -> ensureLinkedProfile(user));
    }

    @Transactional
    public void syncUserProfile(AppUser user) {
        Employee employee = forUser(user);
        employee.setName(user.getFullName());
        employee.setDepartment(user.getDepartment());
        repo.save(employee);
    }

    @Transactional
    public Employee create(Employee e) {
        if (e.getName() == null || e.getName().isBlank()) {
            throw new IllegalArgumentException("Employee name is required");
        }
        if (e.getEmail() == null || e.getEmail().isBlank()) {
            throw new IllegalArgumentException("Employee email is required");
        }
        if (repo.findByEmailIgnoreCase(e.getEmail()).isPresent()) {
            throw new IllegalStateException("An employee with email " + e.getEmail() + " already exists");
        }
        e.setStatus(e.getStatus() == null ? "Active" : e.getStatus());
        if (e.getSalary() == null) {
            e.setSalary(0.0);
        }
        return repo.save(e);
    }

    @Transactional
    public Employee update(Long id, Employee data) {
        Employee e = getById(id);
        if (e.getUser() != null && !e.getEmail().equalsIgnoreCase(data.getEmail())) {
            throw new IllegalArgumentException("Cannot modify linked account email directly");
        }
        e.setName(data.getName());
        e.setEmail(data.getEmail());
        e.setDepartment(data.getDepartment());
        e.setJobTitle(data.getJobTitle());
        e.setStatus(data.getStatus() == null ? e.getStatus() : data.getStatus());
        if (data.getSalary() != null && data.getSalary() >= 0) {
            e.setSalary(data.getSalary());
        }
        if (e.getUser() != null) {
            e.getUser().setFullName(data.getName());
            e.getUser().setDepartment(data.getDepartment());
        }
        return repo.save(e);
    }

    @Transactional
    public void delete(Long id) {
        if (!repo.existsById(id)) {
            throw new IllegalArgumentException("Employee not found with id: " + id);
        }
        repo.deleteById(id);
    }
}
