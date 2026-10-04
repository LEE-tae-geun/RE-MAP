package com.remap.board.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.board.content.BoardContent;
import com.remap.board.entity.Board;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 게시글 응답. 작성/수정 결과와 상세 조회에서 쓴다.
 *
 * <p>blocks 가 실제 본문이고, content 는 글자만 이어 붙인 값이다. (예전 화면과 검색 미리보기 호환용)
 */
@Schema(description = "게시글 응답")
public record BoardResponse(
        @Schema(description = "게시글 고유번호", example = "1") Long id,
        @Schema(description = "카테고리 코드", example = "REVIEW") String category,
        @Schema(description = "카테고리 이름", example = "맛집후기") @JsonProperty("category_name") String categoryName,
        @Schema(description = "제목", example = "종로 삼계탕 맛집 탐방기") String title,
        @Schema(description = "글자만 이어 붙인 본문") String content,
        @Schema(description = "본문 블록 (글/사진/동영상/유튜브 순서대로)") List<BoardContent.Block> blocks,
        @Schema(description = "작성자 고유번호", example = "2") @JsonProperty("user_id") Long userId,
        @Schema(description = "작성자 이름", example = "김민지") @JsonProperty("user_name") String userName,
        @Schema(description = "작성 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static BoardResponse from(Board board) {
        return new BoardResponse(
                board.getId(),
                board.getCategory().name(),
                board.getCategory().label(),
                board.getTitle(),
                BoardContent.plainText(board.getContent()),
                BoardContent.parse(board.getContent()),
                board.getUser().getId(),
                board.getUser().getUserName(),
                board.getCreatedAt());
    }
}
