package com.remap.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * 맛집 등록 요청 DTO.
 *
 * <p>카카오 장소 검색(GET /api/restaurants/kakao-search) 결과에서 고른 장소의 id, 상호명, 좌표를 보낸다. 서버는 이 값으로 카카오에
 * 다시 물어 실제로 있는 장소인지 확인하고, 저장하는 상호명/주소/좌표/전화번호/카테고리는 카카오 응답 값을 쓴다. 사용자가 이 값들을 바꿔
 * 보내도 저장되지 않는다.
 *
 * <p>소개, 영업시간, 가격대, 이미지는 카카오가 주지 않는 정보라 사용자가 선택으로 적는다.
 */
@Schema(description = "맛집 등록 요청 (카카오맵에서 확인된 장소만)")
public record RestaurantRegisterRequest(
        @Schema(description = "카카오 장소 id", example = "8165530")
                @JsonProperty("kakao_place_id")
                @NotBlank(message = "카카오 장소를 선택해주세요.")
                @Pattern(regexp = "\\d{1,20}", message = "카카오 장소 id 형식이 올바르지 않습니다.")
                String kakaoPlaceId,
        @Schema(description = "검색 결과의 상호명 (확인용)", example = "토속촌삼계탕")
                @NotBlank(message = "상호명이 필요합니다.")
                @Size(max = 100, message = "상호명은 100자 이하여야 합니다.")
                String name,
        @Schema(description = "검색 결과의 위도 (확인용)", example = "37.5779")
                @NotNull(message = "위도가 필요합니다.")
                @DecimalMin(value = "-90.0", message = "위도는 -90 이상이어야 합니다.")
                @DecimalMax(value = "90.0", message = "위도는 90 이하여야 합니다.")
                BigDecimal latitude,
        @Schema(description = "검색 결과의 경도 (확인용)", example = "126.9708")
                @NotNull(message = "경도가 필요합니다.")
                @DecimalMin(value = "-180.0", message = "경도는 -180 이상이어야 합니다.")
                @DecimalMax(value = "180.0", message = "경도는 180 이하여야 합니다.")
                BigDecimal longitude,

        /* --- 아래는 사용자가 적는 선택 항목이다. --- */

        @Schema(description = "가게 소개", example = "줄 서서 먹는 삼계탕집입니다.")
                @Size(max = 2000, message = "소개는 2000자 이하로 입력해주세요.")
                String description,
        @Schema(description = "영업시간", example = "매일 10:00 - 22:00")
                @Size(max = 255, message = "영업시간은 255자 이하로 입력해주세요.")
                @JsonProperty("open_hours")
                String openHours,
        @Schema(description = "가격대", example = "2만원대")
                @Size(max = 20, message = "가격대는 20자 이하로 입력해주세요.")
                @JsonProperty("price_range")
                String priceRange,
        @Schema(description = "대표 이미지 URL")
                @Size(max = 500, message = "이미지 주소는 500자 이하로 입력해주세요.")
                @Pattern(regexp = "^$|^https?://.*", message = "이미지 주소는 http 또는 https 로 시작해야 합니다.")
                @JsonProperty("image_url")
                String imageUrl) {}
