package com.employeems;

import com.employeems.dashboard.DailySales;
import com.employeems.dashboard.DailySalesRepository;
import com.employeems.dashboard.Product;
import com.employeems.dashboard.ProductRepository;
import com.employeems.user.Role;
import com.employeems.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final DailySalesRepository sales;
    private final ProductRepository products;

    public DataInitializer(UserRepository users, PasswordEncoder encoder,
                           DailySalesRepository sales, ProductRepository products) {
        this.users = users;
        this.encoder = encoder;
        this.sales = sales;
        this.products = products;
    }

    @Override
    public void run(String... args) {
        disableLegacyDemoAdmin();
        seedShowcaseSales();
        seedShowcaseProducts();
    }

    private void disableLegacyDemoAdmin() {
        users.findByEmail("admin@company.com")
            .filter(user -> user.getRole() == Role.ADMIN
                && "Admin User".equals(user.getFullName())
                && encoder.matches("Admin@12345", user.getPassword()))
            .ifPresent(user -> {
                // Older versions created a publicly documented default admin account.
                // Keep its linked history but make the published credentials unusable.
                user.setRole(Role.EMPLOYEE);
                user.setPassword(encoder.encode(UUID.randomUUID().toString()));
                users.save(user);
            });
    }

    private void seedShowcaseSales() {
        // Ensure every day in the dashboard's rolling week has a value. Existing
        // recorded sales are left intact; only missing dates receive starter totals.
        int[] orders = {18, 22, 20, 27, 24, 31, 28};
        int[] revenue = {42600, 51800, 47200, 63400, 58900, 74600, 68200};
        int[] costs = {28100, 33500, 31000, 41200, 38200, 48300, 44300};
        LocalDate today = LocalDate.now();
        for (int i = 0; i < orders.length; i++) {
            LocalDate dayDate = today.minusDays(orders.length - 1L - i);
            if (sales.findByDate(dayDate).isPresent()) continue;

            DailySales day = new DailySales();
            day.setDate(dayDate);
            day.setOrders(orders[i]);
            day.setRevenue(BigDecimal.valueOf(revenue[i]));
            day.setCostOfGoods(BigDecimal.valueOf(costs[i]));
            sales.save(day);
        }
    }

    private void seedShowcaseProducts() {
        if (products.count() > 0) return;

        List<ProductSeed> showcase = List.of(
            new ProductSeed("Headphones", 2999, 2799, 84, 19),
            new ProductSeed("Mobile Phone", 24999, 25999, 42, 12),
            new ProductSeed("Smartwatch", 6999, 6499, 57, 8),
            new ProductSeed("Laptop", 62999, 61999, 26, 6),
            new ProductSeed("Tablet", 18999, 18999, 33, 5)
        );
        showcase.forEach(seed -> {
            Product product = new Product();
            product.setName(seed.name());
            product.setPrice(BigDecimal.valueOf(seed.price()));
            product.setPreviousPrice(BigDecimal.valueOf(seed.previousPrice()));
            product.setStock(seed.stock());
            product.setAverageDailyUnitsSold(seed.dailyUnits());
            product.setActive(true);
            products.save(product);
        });
    }

    private record ProductSeed(String name, long price, long previousPrice, int stock, int dailyUnits) {}
}

