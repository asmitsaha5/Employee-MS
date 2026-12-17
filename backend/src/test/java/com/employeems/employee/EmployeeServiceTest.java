package com.employeems.employee;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.util.Optional;

import com.employeems.user.AppUser;
import org.junit.jupiter.api.Test;

class EmployeeServiceTest {

    private final EmployeeRepository repo = mock(EmployeeRepository.class);
    private final EmployeeService service = new EmployeeService(repo);

    @Test
    void createSetsActiveStatusAndDefaultSalary() {
        Employee e = new Employee();
        e.setName("Jane Doe");
        e.setEmail("jane@company.com");

        when(repo.findByEmailIgnoreCase("jane@company.com")).thenReturn(Optional.empty());
        when(repo.save(any())).thenAnswer(call -> call.getArgument(0));

        Employee saved = service.create(e);

        assertEquals("Active", saved.getStatus());
        assertEquals(0.0, saved.getSalary());
        verify(repo).save(e);
    }

    @Test
    void createRejectsDuplicateEmail() {
        Employee e = new Employee();
        e.setName("Jane Doe");
        e.setEmail("existing@company.com");

        when(repo.findByEmailIgnoreCase("existing@company.com")).thenReturn(Optional.of(new Employee()));

        assertThrows(IllegalStateException.class, () -> service.create(e));
        verify(repo, never()).save(any());
    }

    @Test
    void ensureLinkedProfileCreatesNewEmployeeWhenNoneExists() {
        AppUser user = new AppUser();
        user.setEmail("user@company.com");
        user.setFullName("User Fullname");
        user.setDepartment("Finance");

        when(repo.findByUser_Id(user.getId())).thenReturn(Optional.empty());
        when(repo.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.empty());
        when(repo.save(any())).thenAnswer(call -> call.getArgument(0));

        Employee linked = service.ensureLinkedProfile(user);

        assertEquals("User Fullname", linked.getName());
        assertEquals("user@company.com", linked.getEmail());
        assertEquals("Finance", linked.getDepartment());
        assertEquals(30000.0, linked.getSalary());
    }
}

