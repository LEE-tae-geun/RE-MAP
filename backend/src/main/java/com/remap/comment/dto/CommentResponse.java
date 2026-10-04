package com.remap.comment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.comment.entity.Comment;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/** 댓글 응답. */
@Schema(description = "댓글 응답")
public record CommentResponse(
        @Schema(description = "댓글 고유번호", example = "1") Long id,
        @Schema(description = "게시글 고유번호", example = "1") @JsonProperty("board_id") Long boardId,
        @Schema(description = "작성자 고유번호", example = "3") @JsonProperty("user_id") Long userId,
        @Schema(description = "작성자 이름", example = "박서준") @JsonProperty("user_name") String userName,
        @Schema(description = "댓글 내용", example = "저도 가보고 싶네요!") String content,
        @Schema(description = "작성 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static CommentResponse from(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getBoard().getId(),
                comment.getUser().getId(),
                comment.getUser().getUserName(),
                comment.getContent(),
                comment.getCreatedAt());
    }
}
