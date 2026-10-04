package com.remap.restaurant.kakao;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriBuilder;

/**
 * 카카오 로컬 API (키워드로 장소 검색) 호출.
 *
 * <p>REST API 키는 환경변수 KAKAO_REST_API_KEY 로만 받는다. 프론트엔드의 JavaScript 키와는 다른 키다. 키가 없으면 맛집 등록 관련
 * 기능만 503 으로 막히고, 맛집 조회 등 나머지는 그대로 동작한다.
 *
 * <p>카카오 로컬 API 에는 "장소 id 로 한 곳 조회" 기능이 없다. 그래서 존재 확인은 상호명 + 좌표로 다시 검색해 결과 안에 같은 id 가
 * 있는지 보는 방식으로 한다.
 */
@Component
public class KakaoLocalClient {

    private static final Logger log = LoggerFactory.getLogger(KakaoLocalClient.class);

    /** 카카오 키워드 검색 한 페이지 최대 개수 */
    private static final int MAX_SIZE = 15;

    /** 존재 확인 시 좌표 주변 반경(m). 사용자가 고른 장소의 좌표 자체로 찾으므로 넉넉히 잡는다. */
    private static final int VERIFY_RADIUS_METERS = 500;

    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final String restApiKey;

    public KakaoLocalClient(
            ObjectMapper objectMapper,
            @Value("${kakao.rest-api-key:}") String restApiKey,
            @Value("${kakao.local.base-url:https://dapi.kakao.com}") String baseUrl) {

        this.objectMapper = objectMapper;
        this.restApiKey = restApiKey == null ? "" : restApiKey.trim();

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(5));

        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return !restApiKey.isEmpty();
    }

    /**
     * 키워드로 장소를 검색한다. 좌표를 주면 그 근처 결과가 먼저 나온다.
     *
     * @param longitude 경도(x). 없으면 null
     * @param latitude 위도(y). 없으면 null
     * @param radiusMeters 반경(m). 좌표가 있을 때만 쓰며, 없으면 null
     */
    public List<KakaoPlace> searchKeyword(
            String query, Double longitude, Double latitude, Integer radiusMeters) {

        if (!isConfigured()) {
            throw new BusinessException(ErrorCode.KAKAO_NOT_CONFIGURED);
        }

        String raw;
        try {
            raw =
                    restClient
                            .get()
                            .uri(builder -> buildUri(builder, query, longitude, latitude, radiusMeters))
                            .header("Authorization", "KakaoAK " + restApiKey)
                            .retrieve()
                            .body(String.class);
        } catch (Exception e) {
            // 요청 헤더(키)는 예외 메시지에 들어가지 않는다.
            log.warn("카카오 장소 검색 실패: {} - {}", e.getClass().getSimpleName(), e.getMessage());
            throw new BusinessException(ErrorCode.KAKAO_API_ERROR);
        }

        return parse(raw);
    }

    /**
     * 카카오맵에 실제로 있는 장소인지 확인하고, 있으면 카카오가 돌려준 정보를 준다.
     *
     * <p>사용자가 보낸 상호명과 좌표로 다시 검색해 같은 장소 id 가 결과에 있어야 통과한다. 결과로 돌려주는 정보는 사용자가 보낸 값이
     * 아니라 카카오 응답이다.
     */
    public Optional<KakaoPlace> findPlace(
            String kakaoPlaceId, String name, double latitude, double longitude) {

        return searchKeyword(name, longitude, latitude, VERIFY_RADIUS_METERS).stream()
                .filter(place -> kakaoPlaceId.equals(place.id()))
                .findFirst();
    }

    private java.net.URI buildUri(
            UriBuilder builder, String query, Double longitude, Double latitude, Integer radiusMeters) {

        builder.path("/v2/local/search/keyword.json")
                .queryParam("query", query)
                .queryParam("size", MAX_SIZE);

        if (longitude != null && latitude != null) {
            builder.queryParam("x", longitude).queryParam("y", latitude);
            if (radiusMeters != null) {
                builder.queryParam("radius", radiusMeters);
            }
        }
        return builder.build();
    }

    private List<KakaoPlace> parse(String raw) {
        try {
            JsonNode root = objectMapper.readTree(raw == null ? "{}" : raw);
            List<KakaoPlace> places = new ArrayList<>();
            for (JsonNode d : root.path("documents")) {
                places.add(
                        new KakaoPlace(
                                d.path("id").asText(),
                                d.path("place_name").asText(),
                                d.path("category_name").asText(null),
                                d.path("category_group_code").asText(null),
                                emptyToNull(d.path("phone").asText(null)),
                                d.path("address_name").asText(null),
                                emptyToNull(d.path("road_address_name").asText(null)),
                                d.path("x").asText(),
                                d.path("y").asText(),
                                emptyToNull(d.path("place_url").asText(null))));
            }
            return places;
        } catch (Exception e) {
            log.warn("카카오 응답을 읽지 못했습니다: {}", e.getClass().getSimpleName());
            throw new BusinessException(ErrorCode.KAKAO_API_ERROR);
        }
    }

    private static String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
