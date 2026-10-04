package com.remap.board.entity;

import java.util.Arrays;
import java.util.Optional;

/**
 * 블로그 게시글 카테고리.
 *
 * <p>DB(board.category)에는 영문 이름(REVIEW 등)이 들어가고, 화면에는 label 을 보여준다.
 */
public enum BoardCategory {
    REVIEW("맛집후기"),
    RECIPE("레시피"),
    STORY("음식 이야기"),
    TRAVEL("맛집 여행"),
    RECOMMEND("추천");

    /** 카테고리가 생기기 전에 쓴 기존 글의 값 (DB 기본값과 같다). 새 글은 반드시 직접 고른다. */
    public static final BoardCategory DEFAULT = REVIEW;

    private final String label;

    BoardCategory(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /** "RECIPE" 같은 코드로 찾는다. 대소문자는 가리지 않는다. */
    public static Optional<BoardCategory> fromCode(String code) {
        if (code == null) {
            return Optional.empty();
        }
        String trimmed = code.trim();
        return Arrays.stream(values()).filter(c -> c.name().equalsIgnoreCase(trimmed)).findFirst();
    }
}
