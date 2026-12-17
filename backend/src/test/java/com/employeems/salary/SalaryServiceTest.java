package com.employeems.salary;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.util.Optional;

import com.employeems.employee.Employee;
import com.employeems.employee.EmployeeRepository;
import org.junit.jupiter.api.Test;

class SalaryServiceTest {
    private final SalaryRepository repo = mock(SalaryRepository.class);
    private final EmployeeRepository employees = mock(EmployeeRepository.class);
    private final SalaryService service = new SalaryService(repo, employees);

    @Test
    void createRequiresExistingEmployeeAndSetsPendingStatus() {
        SalaryRequest request = new SalaryRequest();
        request.setEmployeeId(5L);
        request.setCurrentSalary(30000);
        request.setRequestedSalary(35000);
        request.setStatus("APPROVED");

        Employee emp = new Employee();
        emp.setId(5L);
        emp.setSalary(30000.0);
        when(employees.findById(5L)).thenReturn(Optional.of(emp));
        when(repo.save(any())).thenAnswer(call -> call.getArgument(0));

        SalaryRequest saved = service.create(request);

        assertEquals("PENDING", saved.getStatus());
        assertNull(saved.getReviewedBy());
        verify(repo).save(request);
    }

    @Test
    void createRejectsUnknownEmployee() {
        SalaryRequest request = new SalaryRequest();
        request.setEmployeeId(5L);
        when(employees.findById(5L)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> service.create(request));
        verify(repo, never()).save(any());
    }

    @Test
    void approvingSalaryUpdatesEmployeeSalary() {
        SalaryRequest request = new SalaryRequest();
        request.setId(10L);
        request.setEmployeeId(5L);
        request.setCurrentSalary(30000);
        request.setRequestedSalary(45000);
        request.setStatus("PENDING");

        Employee emp = new Employee();
        emp.setId(5L);
        emp.setSalary(30000.0);

        when(repo.findById(10L)).thenReturn(Optional.of(request));
        when(employees.findById(5L)).thenReturn(Optional.of(emp));
        when(repo.save(any())).thenAnswer(call -> call.getArgument(0));

        SalaryRequest reviewed = service.review(10L, "APPROVED", "admin@company.com");

        assertEquals("APPROVED", reviewed.getStatus());
        assertEquals("admin@company.com", reviewed.getReviewedBy());
        assertEquals(45000.0, emp.getSalary());
        verify(employees).save(emp);
    }
}
