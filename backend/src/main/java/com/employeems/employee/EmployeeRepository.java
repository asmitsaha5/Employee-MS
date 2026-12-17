package com.employeems.employee;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface EmployeeRepository extends JpaRepository<Employee,Long> {
    Optional<Employee> findByUser_Id(Long userId);
    Optional<Employee> findByEmailIgnoreCase(String email);
}
