package com.remap.map.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** 지도에 맛집 여러 곳을 한 번에 담는 요청. */
@Schema(description = "지도에 맛집 여러 곳 담기")
public record MapRestaurantsAddRequest(
        @Schema(description = "담을 맛집 고유번호 목록 (1~100곳)", example = "[1, 3, 7]")
                @JsonProperty("restaurant_ids")
                @NotEmpty(message = "담을 맛집을 하나 이상 골라주세요.")
                @Size(max = 100, message = "한 번에 담을 수 있는 맛집은 100곳까지입니다.")
                List<@NotNull(message = "맛집 고유번호가 비어 있습니다.") Long> restaurantIds) {}
