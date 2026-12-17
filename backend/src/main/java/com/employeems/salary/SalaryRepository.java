package com.employeems.salary;
import org.springframework.data.jpa.repository.JpaRepository;
public interface SalaryRepository extends JpaRepository<SalaryRequest,Long>{}
