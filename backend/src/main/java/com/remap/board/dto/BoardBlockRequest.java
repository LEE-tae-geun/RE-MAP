package com.remap.board.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 게시글 본문 블록 하나.
 *
 * <ul>
 *   <li>text: text 필수
 *   <li>image / video: url 필수. POST /api/uploads 로 올려서 받은 주소만 쓸 수 있다. caption 선택
 *   <li>youtube: video_id 필수 (유튜브 영상 id 11자리)
 * </ul>
 *
 * <p>종류별 필수값과 주소 검사는 BoardService 에서 한다.
 */
@Schema(description = "본문 블록")
public record BoardBlockRequest(
        @Schema(description = "text / image / video / youtube", example = "text")
                @NotBlank(message = "블록 종류가 비어 있습니다.")
                String type,
        @Schema(description = "글 (text 블록)", example = "오늘은 종로에 있는 삼계탕집을 다녀왔어요.")
                @Size(max = 5000, message = "글 블록 하나는 5000자 이하로 입력해주세요.")
                String text,
        @Schema(description = "올린 파일 주소 (image / video 블록)", example = "/uploads/2026/10/3f2a....jpg")
                @Size(max = 200, message = "파일 주소가 너무 깁니다.")
                String url,
        @Schema(description = "유튜브 영상 id (youtube 블록)", example = "dQw4w9WgXcQ")
                @JsonProperty("video_id")
                @Size(max = 20, message = "유튜브 영상 id 가 너무 깁니다.")
                String videoId,
        @Schema(description = "사진/동영상 설명 (선택)", example = "대표 메뉴 삼계탕")
                @Size(max = 200, message = "설명은 200자 이하로 입력해주세요.")
                String caption) {}
