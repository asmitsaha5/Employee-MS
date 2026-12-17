package com.employeems.dashboard;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "products")
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true) private String name;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal price;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal previousPrice;
    @Column(nullable = false) private int stock;
    @Column(nullable = false) private int averageDailyUnitsSold;
    @Column(nullable = false) private boolean active = true;

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getPreviousPrice() { return previousPrice; }
    public void setPreviousPrice(BigDecimal previousPrice) { this.previousPrice = previousPrice; }
    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }
    public int getAverageDailyUnitsSold() { return averageDailyUnitsSold; }
    public void setAverageDailyUnitsSold(int averageDailyUnitsSold) { this.averageDailyUnitsSold = averageDailyUnitsSold; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
