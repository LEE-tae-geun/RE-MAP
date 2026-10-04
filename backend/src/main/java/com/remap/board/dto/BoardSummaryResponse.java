package com.remap.board.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.board.content.BoardContent;
import com.remap.board.entity.Board;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/** 게시글 목록 응답. 본문 전체 대신 앞부분과 대표 사진만 내려준다. */
@Schema(description = "게시글 목록 항목")
public record BoardSummaryResponse(
        @Schema(description = "게시글 고유번호", example = "1") Long id,
        @Schema(description = "카테고리 코드", example = "REVIEW") String category,
        @Schema(description = "카테고리 이름", example = "맛집후기") @JsonProperty("category_name") String categoryName,
        @Schema(description = "제목", example = "종로 삼계탕 맛집 탐방기") String title,
        @Schema(description = "본문 글 미리보기 (최대 150자)") String excerpt,
        @Schema(description = "대표 사진 (본문의 첫 사진). 없으면 null") @JsonProperty("thumbnail_url")
                String thumbnailUrl,
        @Schema(description = "동영상(올린 파일 또는 유튜브)이 들어 있는지") @JsonProperty("has_video") boolean hasVideo,
        @Schema(description = "작성자 고유번호", example = "2") @JsonProperty("user_id") Long userId,
        @Schema(description = "작성자 이름", example = "김민지") @JsonProperty("user_name") String userName,
        @Schema(description = "댓글 수", example = "2") @JsonProperty("comment_count") long commentCount,
        @Schema(description = "작성 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    private static final int EXCERPT_LENGTH = 150;

    public static BoardSummaryResponse of(Board board, long commentCount) {
        String raw = board.getContent();
        return new BoardSummaryResponse(
                board.getId(),
                board.getCategory().name(),
                board.getCategory().label(),
                board.getTitle(),
                excerpt(BoardContent.plainText(raw)),
                BoardContent.firstImageUrl(raw),
                BoardContent.hasVideo(raw),
                board.getUser().getId(),
                board.getUser().getUserName(),
                commentCount,
                board.getCreatedAt());
    }

    private static String excerpt(String content) {
        String singleLine = content.replaceAll("\\s+", " ").trim();
        return singleLine.length() <= EXCERPT_LENGTH
                ? singleLine
                : singleLine.substring(0, EXCERPT_LENGTH) + "...";
    }
}
