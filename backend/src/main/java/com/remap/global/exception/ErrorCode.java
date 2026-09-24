package com.remap.global.exception;

import org.springframework.http.HttpStatus;

/**
 * 서비스 전역에서 사용하는 에러 코드.
 *
 * <p>기능이 추가될 때마다 도메인별 코드(USER_xxx, REST_xxx ...)를 여기에 추가한다.
 */
public enum ErrorCode {

    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "COMMON_001", "입력값이 올바르지 않습니다."),
    INVALID_REQUEST_BODY(HttpStatus.BAD_REQUEST, "COMMON_002", "요청 본문을 읽을 수 없습니다."),
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "COMMON_999", "서버 오류가 발생했습니다."),

    // 회원
    DUPLICATE_EMAIL(HttpStatus.CONFLICT, "USER_001", "이미 사용 중인 이메일입니다."),
    PASSWORD_MISMATCH(HttpStatus.BAD_REQUEST, "USER_002", "비밀번호와 비밀번호 확인이 일치하지 않습니다."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "USER_003", "존재하지 않는 회원입니다."),

    // 맛집
    DUPLICATE_RESTAURANT(HttpStatus.CONFLICT, "REST_001", "이미 등록된 맛집입니다."),
    RESTAURANT_NOT_FOUND(HttpStatus.NOT_FOUND, "REST_002", "존재하지 않는 맛집입니다."),
    INCOMPLETE_LOCATION(HttpStatus.BAD_REQUEST, "REST_003", "위치 검색은 latitude 와 longitude 를 함께 입력해야 합니다."),
    INVALID_SORT_PROPERTY(
            HttpStatus.BAD_REQUEST, "REST_004", "정렬은 id, name, category, createdAt 만 가능합니다."),

    // 리뷰
    REVIEW_NOT_FOUND(HttpStatus.NOT_FOUND, "REVIEW_001", "존재하지 않는 리뷰입니다."),
    REVIEW_FORBIDDEN(HttpStatus.FORBIDDEN, "REVIEW_002", "본인이 작성한 리뷰만 수정하거나 삭제할 수 있습니다."),

    // 내 맛집 지도
    ALREADY_SAVED_RESTAURANT(HttpStatus.CONFLICT, "MAP_001", "이미 저장한 맛집입니다."),
    NOT_SAVED_RESTAURANT(HttpStatus.NOT_FOUND, "MAP_002", "저장하지 않은 맛집입니다."),
    MAP_NOT_FOUND(HttpStatus.NOT_FOUND, "MAP_003", "존재하지 않는 지도입니다."),
    MAP_FORBIDDEN(HttpStatus.FORBIDDEN, "MAP_004", "본인의 지도만 수정하거나 삭제할 수 있습니다."),
    MAP_PRIVATE(HttpStatus.FORBIDDEN, "MAP_005", "비공개 지도는 소유자만 볼 수 있습니다."),

    // 인증
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "AUTH_001", "인증이 필요합니다."),
    // 이메일이 없는 경우와 비밀번호가 틀린 경우를 같은 메시지로 처리한다.
    // 어느 쪽이 틀렸는지 알려주면 가입된 이메일을 추측할 수 있기 때문이다.
    LOGIN_FAILED(HttpStatus.UNAUTHORIZED, "AUTH_002", "이메일 또는 비밀번호가 올바르지 않습니다.");

    private final HttpStatus status;
    private final String code;
    private final String message;

    ErrorCode(HttpStatus status, String code, String message) {
        this.status = status;
        this.code = code;
        this.message = message;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }
}
