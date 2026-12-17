package com.employeems.dashboard;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "daily_sales", uniqueConstraints = @UniqueConstraint(columnNames = "sales_date"))
public class DailySales {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "sales_date", nullable = false) private LocalDate date;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal revenue;
    @Column(nullable = false) private int orders;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal costOfGoods;

    public Long getId() { return id; }
    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public BigDecimal getRevenue() { return revenue; }
    public void setRevenue(BigDecimal revenue) { this.revenue = revenue; }
    public int getOrders() { return orders; }
    public void setOrders(int orders) { this.orders = orders; }
    public BigDecimal getCostOfGoods() { return costOfGoods; }
    public void setCostOfGoods(BigDecimal costOfGoods) { this.costOfGoods = costOfGoods; }
}
