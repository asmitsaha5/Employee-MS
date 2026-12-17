package com.employeems.dashboard;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class DashboardService {

    private final DailySalesRepository salesRepository;
    private final ProductRepository productRepository;

    public DashboardService(DailySalesRepository salesRepository, ProductRepository productRepository) {
        this.salesRepository = salesRepository;
        this.productRepository = productRepository;
    }

    public Map<String, Object> summary() {
        LocalDate today = LocalDate.now();
        List<DailySales> week = salesRepository.findByDateBetweenOrderByDateAsc(today.minusDays(6), today);
        List<Product> products = productRepository.findByActiveTrueOrderByIdAsc();

        List<Map<String, Object>> daily = week.stream().map(s -> Map.<String, Object>of(
            "date", s.getDate(),
            "day", s.getDate().getDayOfWeek().getDisplayName(java.time.format.TextStyle.SHORT, Locale.ENGLISH),
            "revenue", s.getRevenue(),
            "sales", s.getOrders(),
            "costOfGoods", s.getCostOfGoods()
        )).toList();

        BigDecimal revenue = week.stream()
            .filter(s -> s.getDate().equals(today))
            .map(DailySales::getRevenue)
            .findFirst()
            .orElse(BigDecimal.ZERO);

        int orders = week.stream()
            .filter(s -> s.getDate().equals(today))
            .mapToInt(DailySales::getOrders)
            .findFirst()
            .orElse(0);

        BigDecimal cost = week.stream()
            .filter(s -> s.getDate().equals(today))
            .map(DailySales::getCostOfGoods)
            .findFirst()
            .orElse(BigDecimal.ZERO);

        BigDecimal margin = revenue.signum() == 0
            ? BigDecimal.ZERO
            : revenue.subtract(cost).multiply(BigDecimal.valueOf(100)).divide(revenue, 1, RoundingMode.HALF_UP);

        // Pre-calculate sum once in O(N) rather than recalculating inside the loop (O(N^2))
        final int totalDailySales = products.stream().mapToInt(Product::getAverageDailyUnitsSold).sum();

        List<Map<String, Object>> productRows = products.stream().map(p -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("product", p.getName());
            row.put("today", p.getPrice());
            row.put("tomorrow", p.getPrice());
            row.put("previousPrice", p.getPreviousPrice());

            BigDecimal priceDelta = p.getPreviousPrice() == null || p.getPreviousPrice().signum() == 0
                ? BigDecimal.ZERO
                : p.getPrice().subtract(p.getPreviousPrice()).multiply(BigDecimal.valueOf(100))
                    .divide(p.getPreviousPrice(), 1, RoundingMode.HALF_UP);
            row.put("change", (priceDelta.signum() > 0 ? "+" : "") + priceDelta.toPlainString() + "%");

            int share = totalDailySales == 0 ? 0 : BigDecimal.valueOf(p.getAverageDailyUnitsSold())
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(totalDailySales), 0, RoundingMode.HALF_UP).intValue();
            row.put("share", share);
            row.put("units", p.getAverageDailyUnitsSold());
            row.put("remaining", p.getStock());
            row.put("predicted", Math.max(0, p.getStock() - p.getAverageDailyUnitsSold()));
            return row;
        }).sorted((a, b) -> Integer.compare((Integer) b.get("units"), (Integer) a.get("units")))
          .limit(5)
          .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("revenueData", daily);
        result.put("todayRevenue", revenue);
        result.put("todayOrders", orders);
        result.put("todayCostOfGoods", cost);
        result.put("grossMarginPercent", margin);
        result.put("products", productRows);
        result.put("projections", Map.of(
            "inventoryMethod", "stock minus average daily units sold",
            "priceMethod", "current price held constant"
        ));
        return result;
    }

    public List<DailySales> sales(LocalDate from, LocalDate to) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(30) : from;
        if (start.isAfter(end)) {
            throw new IllegalArgumentException("from date must be on or before to date");
        }
        return salesRepository.findByDateBetweenOrderByDateAsc(start, end);
    }

    public DailySales saveSales(DailySales sales) {
        if (sales.getDate() == null || sales.getRevenue() == null || sales.getCostOfGoods() == null ||
            sales.getRevenue().signum() < 0 || sales.getCostOfGoods().signum() < 0 || sales.getOrders() < 0) {
            throw new IllegalArgumentException("Date, non-negative revenue, cost of goods, and order count are required");
        }
        return salesRepository.findByDate(sales.getDate()).map(existing -> {
            existing.setRevenue(sales.getRevenue());
            existing.setCostOfGoods(sales.getCostOfGoods());
            existing.setOrders(sales.getOrders());
            return salesRepository.save(existing);
        }).orElseGet(() -> salesRepository.save(sales));
    }

    public List<Product> products() {
        return productRepository.findByActiveTrueOrderByIdAsc();
    }

    public Product saveProduct(Product p) {
        validateProduct(p);
        if (p.getPreviousPrice() == null) {
            p.setPreviousPrice(p.getPrice());
        }
        return productRepository.save(p);
    }

    public Product updateProduct(Long id, Product data) {
        Product p = productRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Product not found with id: " + id));
        validateProduct(data);
        p.setName(data.getName());
        if (p.getPrice() != null && !p.getPrice().equals(data.getPrice())) {
            p.setPreviousPrice(p.getPrice());
        }
        p.setPrice(data.getPrice());
        p.setStock(data.getStock());
        p.setAverageDailyUnitsSold(data.getAverageDailyUnitsSold());
        p.setActive(data.isActive());
        return productRepository.save(p);
    }

    private void validateProduct(Product p) {
        if (p.getName() == null || p.getName().isBlank() || p.getPrice() == null || p.getPrice().signum() < 0 ||
            p.getStock() < 0 || p.getAverageDailyUnitsSold() < 0) {
            throw new IllegalArgumentException("Name, non-negative price, stock, and average daily sales are required");
        }
    }
}
