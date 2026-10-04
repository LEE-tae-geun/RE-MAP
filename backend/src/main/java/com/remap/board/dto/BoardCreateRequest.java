package com.remap.board.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * 게시글 작성 요청 DTO.
 *
 * <p>카테고리는 필수다.
 *
 * <p>본문은 blocks(글/사진/동영상/유튜브 블록 목록)로 보낸다. 예전처럼 content(글만)로 보내도 되며, 그 경우 글 블록 하나로
 * 저장된다. 둘 다 오면 blocks 를 쓴다.
 */
@Schema(description = "게시글 작성 요청")
public record BoardCreateRequest(
        @Schema(description = "제목", example = "종로 삼계탕 맛집 탐방기")
                @NotBlank(message = "제목을 입력해주세요.")
                @Size(max = 200, message = "제목은 200자 이하로 입력해주세요.")
                String title,
        @Schema(
                        description =
                                "카테고리. REVIEW(맛집후기), RECIPE(레시피), STORY(음식 이야기),"
                                        + " TRAVEL(맛집 여행), RECOMMEND(추천). 필수",
                        example = "RECIPE")
                @NotBlank(message = "카테고리를 선택해주세요.")
                String category,
        @Schema(description = "본문 (글만 있는 예전 방식, 선택)", example = "오늘은 종로에 있는 한옥집 삼계탕을 다녀왔습니다.")
                @Size(max = 10000, message = "내용은 10000자 이하로 입력해주세요.")
                String content,
        @Schema(description = "본문 블록 목록 (최대 100개)")
                @Size(max = 100, message = "본문 블록은 100개까지 넣을 수 있습니다.")
                List<@Valid BoardBlockRequest> blocks) {}
