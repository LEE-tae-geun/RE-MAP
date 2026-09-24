package com.remap.global.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;
import org.springframework.data.domain.Page;

/**
 * 목록 조회 공통 응답 형식.
 *
 * <p>Spring 의 Page 객체를 그대로 직렬화하면 내부 구조가 노출되고 버전에 따라 형태가 달라질 수 있어, 필요한 값만 담아 직접 내려준다.
 */
@Schema(description = "페이지 응답")
public record PageResponse<T>(
        @Schema(description = "조회 결과 목록") List<T> content,
        @Schema(description = "현재 페이지 번호 (0부터 시작)", example = "0") int page,
        @Schema(description = "페이지당 개수", example = "20") int size,
        @Schema(description = "전체 개수", example = "137")
                @JsonProperty("total_elements")
                long totalElements,
        @Schema(description = "전체 페이지 수", example = "7") @JsonProperty("total_pages")
                int totalPages,
        @Schema(description = "첫 페이지 여부") boolean first,
        @Schema(description = "마지막 페이지 여부") boolean last) {

    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast());
    }
}
