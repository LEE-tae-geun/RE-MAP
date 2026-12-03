package com.remap.board.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.comment.dto.CommentResponse;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/**
 * 게시글 상세 응답. 게시글과 댓글 목록을 한 번에 내려준다.
 *
 * <p>화면이 상세를 열 때 요청을 두 번 보내지 않아도 되도록 묶었다. 댓글만 다시 불러올 때는 댓글 목록 API 를 따로 쓴다.
 */
@Schema(description = "게시글 상세 응답")
public record BoardDetailResponse(
        @Schema(description = "게시글") BoardResponse board,
        @Schema(description = "전체 댓글 수", example = "2") @JsonProperty("comment_count") long commentCount,
        @Schema(description = "댓글 목록 (작성 순, 처음 20개까지. 나머지는 댓글 목록 API 의 after/size 로)")
                List<CommentResponse> comments) {

    public static BoardDetailResponse of(
            BoardResponse board, long commentCount, List<CommentResponse> comments) {
        return new BoardDetailResponse(board, commentCount, comments);
    }
}
