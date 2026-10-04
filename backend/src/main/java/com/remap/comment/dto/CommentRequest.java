package com.remap.comment.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 댓글 작성/수정 요청 DTO. 두 요청의 입력이 내용 하나로 같아서 함께 쓴다. */
@Schema(description = "댓글 작성/수정 요청")
public record CommentRequest(
        @Schema(description = "댓글 내용", example = "저도 가보고 싶네요!")
                @NotBlank(message = "댓글 내용을 입력해주세요.")
                @Size(max = 1000, message = "댓글은 1000자 이하로 입력해주세요.")
                String content) {}
