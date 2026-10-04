package com.remap.mypage.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/**
 * 최근 활동 한 건.
 *
 * <p>target_id 는 활동 종류에 따라 가리키는 대상이 다르다. REVIEW 는 맛집, BOARD 와 COMMENT 는 게시글, MEET_* 는 모임,
 * FOLLOW 는 회원이다. 화면은 type 과 target_id 로 이동할 주소를 만든다.
 */
@Schema(description = "최근 활동")
public record ActivityResponse(
        @Schema(description = "활동 종류") ActivityType type,
        @Schema(description = "이동할 대상의 고유번호", example = "3") @JsonProperty("target_id") Long targetId,
        @Schema(description = "대상 이름 (맛집명, 게시글 제목, 모임 제목, 회원 이름)", example = "한옥집 삼계탕") String title,
        @Schema(description = "내용 요약 (리뷰/댓글 내용 앞부분)") String summary,
        @Schema(description = "활동 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    private static final int SUMMARY_LENGTH = 60;

    public static ActivityResponse of(
            ActivityType type, Long targetId, String title, String summary, LocalDateTime createdAt) {
        return new ActivityResponse(type, targetId, title, shorten(summary), createdAt);
    }

    private static String shorten(String text) {
        if (text == null) {
            return null;
        }
        String singleLine = text.replaceAll("\\s+", " ").trim();
        return singleLine.length() <= SUMMARY_LENGTH
                ? singleLine
                : singleLine.substring(0, SUMMARY_LENGTH) + "...";
    }
}
