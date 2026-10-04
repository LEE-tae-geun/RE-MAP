package com.remap.map.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

/** 여러 곳 담기 결과. 이미 담겨 있던 곳은 에러 없이 건너뛰고 수만 알려준다. */
@Schema(description = "지도에 맛집 여러 곳 담기 결과")
public record MapRestaurantsAddResponse(
        @Schema(description = "바뀐 지도 정보") MapResponse map,
        @Schema(description = "새로 담은 수", example = "3") int added,
        @Schema(description = "이미 담겨 있어 건너뛴 수", example = "1") @JsonProperty("already_included")
                int alreadyIncluded) {}
