package com.employeems.ml;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ml")
public class MlController {

    private final MlClientService mlService;

    public MlController(MlClientService mlService) {
        this.mlService = mlService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return mlService.getHealth();
    }

    @PostMapping("/rag/ask")
    public Map<String, Object> askPolicy(@RequestBody Map<String, String> body) {
        String question = body.getOrDefault("question", "");
        return mlService.askPolicy(question);
    }

    @PostMapping("/attrition/predict")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @SuppressWarnings("unchecked")
    public Map<String, Object> predictAttrition(@RequestBody Map<String, Object> body) {
        Object nested = body.get("features");
        Map<String, Object> features = (nested instanceof Map<?, ?> map)
                ? (Map<String, Object>) map
                : body;
        return mlService.predictAttrition(features);
    }

    @PostMapping("/promotion-readiness")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @SuppressWarnings("unchecked")
    public Map<String, Object> promotionReadiness(@RequestBody Map<String, Object> body) {
        Object nested = body.get("features");
        Map<String, Object> features = (nested instanceof Map<?, ?> map)
                ? (Map<String, Object>) map
                : body;
        return mlService.getPromotionReadiness(features);
    }

    @PostMapping("/forecast/reorder")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> forecastReorder(@RequestBody Map<String, Object> body) {
        return mlService.forecastReorder(body);
    }

    @PostMapping("/fraud/invoice")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> checkInvoiceFraud(@RequestBody Map<String, Object> body) {
        return mlService.checkInvoiceFraud(body);
    }
}

