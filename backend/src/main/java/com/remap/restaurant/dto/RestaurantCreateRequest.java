package com.remap.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * 맛집 등록 요청 DTO.
 *
 * <p>필드와 길이 제한은 restaurant 테이블 컬럼 정의에 맞춘다.
 */
@Schema(description = "맛집 등록 요청")
public record RestaurantCreateRequest(
        @Schema(description = "상호명", example = "한옥집 삼계탕")
                @NotBlank(message = "상호명을 입력해주세요.")
                @Size(max = 100, message = "상호명은 100자 이하로 입력해주세요.")
                String name,
        @Schema(description = "카테고리", example = "한식")
                @NotBlank(message = "카테고리를 입력해주세요.")
                @Size(max = 50, message = "카테고리는 50자 이하로 입력해주세요.")
                String category,
        @Schema(description = "식당 주소", example = "서울 종로구 삼계탕길 12")
                @NotBlank(message = "주소를 입력해주세요.")
                @Size(max = 255, message = "주소는 255자 이하로 입력해주세요.")
                String address,
        @Schema(description = "위도", example = "37.5730000")
                @NotNull(message = "위도를 입력해주세요.")
                @DecimalMin(value = "-90.0", message = "위도는 -90 이상이어야 합니다.")
                @DecimalMax(value = "90.0", message = "위도는 90 이하여야 합니다.")
                BigDecimal latitude,
        @Schema(description = "경도", example = "126.9850000")
                @NotNull(message = "경도를 입력해주세요.")
                @DecimalMin(value = "-180.0", message = "경도는 -180 이상이어야 합니다.")
                @DecimalMax(value = "180.0", message = "경도는 180 이하여야 합니다.")
                BigDecimal longitude,

        /* --- 아래 상세 정보는 모두 선택 항목이다. 비워 두고 등록해도 된다. --- */

        @Schema(description = "가게 소개", example = "50년 전통 삼계탕 전문점입니다.")
                String description,
        @Schema(description = "전화번호", example = "02-733-1240")
                @Size(max = 20, message = "전화번호는 20자 이하로 입력해주세요.")
                String phone,
        @Schema(description = "영업시간", example = "매일 11:00 - 21:30")
                @Size(max = 255, message = "영업시간은 255자 이하로 입력해주세요.")
                @JsonProperty("open_hours")
                String openHours,
        @Schema(description = "가격대", example = "2만원대")
                @Size(max = 20, message = "가격대는 20자 이하로 입력해주세요.")
                @JsonProperty("price_range")
                String priceRange,
        @Schema(description = "대표 이미지 경로/URL")
                @Size(max = 500, message = "이미지 주소는 500자 이하로 입력해주세요.")
                @JsonProperty("image_url")
                String imageUrl) {}
