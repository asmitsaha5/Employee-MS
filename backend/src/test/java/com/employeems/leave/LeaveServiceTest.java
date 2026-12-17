package com.employeems.leave;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.time.LocalDate;
import java.util.Optional;

import com.employeems.employee.EmployeeRepository;
import org.junit.jupiter.api.Test;

class LeaveServiceTest {
    private final LeaveRepository repo = mock(LeaveRepository.class);
    private final EmployeeRepository employees = mock(EmployeeRepository.class);
    private final LeaveService service = new LeaveService(repo, employees);

    @Test
    void createBindsEmployeeAndStartsPending() {
        LeaveRequest input = new LeaveRequest();
        input.setStartDate(LocalDate.now().plusDays(1));
        input.setEndDate(LocalDate.now().plusDays(2));
        input.setLeaveType("Casual");
        when(repo.hasOverlappingLeave(any(), any(), any())).thenReturn(false);
        when(repo.save(any())).thenAnswer(call -> call.getArgument(0));

        LeaveRequest saved = service.create(input, 42L);

        assertEquals(42L, saved.getEmployeeId());
        assertEquals("PENDING", saved.getStatus());
        verify(repo).save(input);
    }

    @Test
    void rejectsReversedLeaveDates() {
        LeaveRequest input = new LeaveRequest();
        input.setStartDate(LocalDate.now().plusDays(2));
        input.setEndDate(LocalDate.now().plusDays(1));
        input.setLeaveType("Casual");

        assertThrows(IllegalArgumentException.class, () -> service.create(input, 42L));
        verify(repo, never()).save(any());
    }

    @Test
    void rejectsPastLeaveDates() {
        LeaveRequest input = new LeaveRequest();
        input.setStartDate(LocalDate.now().minusDays(2));
        input.setEndDate(LocalDate.now().plusDays(1));
        input.setLeaveType("Casual");

        assertThrows(IllegalArgumentException.class, () -> service.create(input, 42L));
        verify(repo, never()).save(any());
    }

    @Test
    void requestCannotBeReviewedTwice() {
        LeaveRequest request = new LeaveRequest();
        request.setStatus("APPROVED");
        when(repo.findById(7L)).thenReturn(Optional.of(request));

        assertThrows(IllegalStateException.class, () -> service.review(7L, "REJECTED", "manager@example.com"));
        verify(repo, never()).save(any());
    }
}
