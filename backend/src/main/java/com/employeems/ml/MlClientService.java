package com.employeems.ml;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.Objects;

@Service
public class MlClientService {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {};

    private final RestClient restClient;

    public MlClientService(RestClient.Builder builder, @Value("${app.ml.service-url:http://localhost:8001}") String mlBaseUrl) {
        this.restClient = builder
            .baseUrl(mlBaseUrl)
            .build();
    }

    public Map<String, Object> getHealth() {
        try {
            return Objects.requireNonNullElse(
                restClient.get()
                    .uri("/health")
                    .accept(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(MAP_TYPE),
                Map.of("status", "unknown")
            );
        } catch (Exception ex) {
            return Map.of("status", "offline", "error", String.valueOf(ex.getMessage()));
        }
    }

    public Map<String, Object> askPolicy(String question) {
        return Objects.requireNonNullElse(
            restClient.post()
                .uri("/rag/ask")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("question", question))
                .retrieve()
                .body(MAP_TYPE),
            Map.of()
        );
    }

    public Map<String, Object> predictAttrition(Map<String, Object> features) {
        return Objects.requireNonNullElse(
            restClient.post()
                .uri("/attrition/predict")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("features", features))
                .retrieve()
                .body(MAP_TYPE),
            Map.of()
        );
    }

    public Map<String, Object> getPromotionReadiness(Map<String, Object> features) {
        return Objects.requireNonNullElse(
            restClient.post()
                .uri("/employee/promotion-readiness")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("features", features))
                .retrieve()
                .body(MAP_TYPE),
            Map.of()
        );
    }

    public Map<String, Object> forecastReorder(Map<String, Object> request) {
        return Objects.requireNonNullElse(
            restClient.post()
                .uri("/forecast/reorder")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(MAP_TYPE),
            Map.of()
        );
    }

    public Map<String, Object> checkInvoiceFraud(Map<String, Object> request) {
        return Objects.requireNonNullElse(
            restClient.post()
                .uri("/fraud/invoice")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(MAP_TYPE),
            Map.of()
        );
    }
}
