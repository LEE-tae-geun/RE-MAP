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
    // DB 락을 제한 시간 안에 얻지 못한 경우. 같은 자원에 요청이 몰릴 때 생긴다.
    RESOURCE_BUSY(HttpStatus.CONFLICT, "COMMON_003", "요청이 몰리고 있습니다. 잠시 후 다시 시도해주세요."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "COMMON_004", "요청한 주소를 찾을 수 없습니다."),
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "COMMON_999", "서버 오류가 발생했습니다."),

    // 회원
    DUPLICATE_EMAIL(HttpStatus.CONFLICT, "USER_001", "이미 사용 중인 이메일입니다."),
    PASSWORD_MISMATCH(HttpStatus.BAD_REQUEST, "USER_002", "비밀번호와 비밀번호 확인이 일치하지 않습니다."),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "USER_003", "존재하지 않는 회원입니다."),
    INVALID_PROFILE_IMAGE(HttpStatus.BAD_REQUEST, "USER_004", "프로필 사진은 이 서비스에 올린 사진만 쓸 수 있습니다."),
    WRONG_CURRENT_PASSWORD(HttpStatus.BAD_REQUEST, "USER_005", "현재 비밀번호가 올바르지 않습니다."),
    SAME_AS_OLD_PASSWORD(HttpStatus.BAD_REQUEST, "USER_006", "새 비밀번호가 지금 비밀번호와 같습니다."),

    // 맛집
    DUPLICATE_RESTAURANT(HttpStatus.CONFLICT, "REST_001", "이미 등록된 맛집입니다."),
    RESTAURANT_NOT_FOUND(HttpStatus.NOT_FOUND, "REST_002", "존재하지 않는 맛집입니다."),
    INCOMPLETE_LOCATION(HttpStatus.BAD_REQUEST, "REST_003", "위치 검색은 latitude 와 longitude 를 함께 입력해야 합니다."),
    INVALID_SORT_PROPERTY(
            HttpStatus.BAD_REQUEST, "REST_004", "정렬은 id, name, category, createdAt, avgRating, reviewCount 만 가능합니다."),
    INVALID_LOCATION_RANGE(
            HttpStatus.BAD_REQUEST,
            "REST_005",
            "위치 값이 올바르지 않습니다. 위도 -90~90, 경도 -180~180, 반경 0 초과 20km 이하로 입력해주세요."),
    PLACE_NOT_FOUND_ON_KAKAO(
            HttpStatus.BAD_REQUEST, "REST_006", "카카오맵에서 확인되지 않는 장소입니다. 검색 결과에서 다시 선택해주세요."),
    NOT_A_RESTAURANT(HttpStatus.BAD_REQUEST, "REST_007", "음식점이나 카페만 맛집으로 등록할 수 있습니다."),
    INVALID_PROVINCE(HttpStatus.BAD_REQUEST, "REST_008", "지원하지 않는 시/도입니다."),
    KAKAO_NOT_CONFIGURED(
            HttpStatus.SERVICE_UNAVAILABLE, "KAKAO_001", "카카오 장소 확인 기능이 설정되지 않아 지금은 맛집을 등록할 수 없습니다."),
    KAKAO_API_ERROR(HttpStatus.BAD_GATEWAY, "KAKAO_002", "카카오맵 확인 중 문제가 생겼습니다. 잠시 후 다시 시도해주세요."),

    // 리뷰
    REVIEW_NOT_FOUND(HttpStatus.NOT_FOUND, "REVIEW_001", "존재하지 않는 리뷰입니다."),
    REVIEW_FORBIDDEN(HttpStatus.FORBIDDEN, "REVIEW_002", "본인이 작성한 리뷰만 수정하거나 삭제할 수 있습니다."),

    // 내 맛집 지도
    ALREADY_SAVED_RESTAURANT(HttpStatus.CONFLICT, "MAP_001", "이미 저장한 맛집입니다."),
    NOT_SAVED_RESTAURANT(HttpStatus.NOT_FOUND, "MAP_002", "저장하지 않은 맛집입니다."),
    MAP_NOT_FOUND(HttpStatus.NOT_FOUND, "MAP_003", "존재하지 않는 지도입니다."),
    MAP_FORBIDDEN(HttpStatus.FORBIDDEN, "MAP_004", "본인의 지도만 수정하거나 삭제할 수 있습니다."),
    MAP_PRIVATE(HttpStatus.FORBIDDEN, "MAP_005", "비공개 지도는 소유자만 볼 수 있습니다."),

    // 밥친구 모임
    MEET_NOT_FOUND(HttpStatus.NOT_FOUND, "MEET_001", "존재하지 않는 모임입니다."),
    MEET_FORBIDDEN(HttpStatus.FORBIDDEN, "MEET_002", "모임 주최자만 수정, 삭제, 마감할 수 있습니다."),
    ALREADY_JOINED_MEET(HttpStatus.CONFLICT, "MEET_003", "이미 참여한 모임입니다."),
    MEET_FULL(HttpStatus.CONFLICT, "MEET_004", "모집 정원이 다 찼습니다."),
    MEET_CLOSED(HttpStatus.CONFLICT, "MEET_005", "모집이 마감된 모임입니다."),
    MEET_DEADLINE_PASSED(HttpStatus.CONFLICT, "MEET_006", "모집 기한이 지난 모임입니다."),
    NOT_JOINED_MEET(HttpStatus.NOT_FOUND, "MEET_007", "참여하지 않은 모임입니다."),
    HOST_CANNOT_LEAVE(
            HttpStatus.BAD_REQUEST, "MEET_008", "주최자는 참여를 취소할 수 없습니다. 모임을 삭제해주세요."),
    MAX_BELOW_CURRENT(HttpStatus.BAD_REQUEST, "MEET_009", "모집 정원을 현재 참여 인원보다 적게 줄일 수 없습니다."),

    // 게시판
    BOARD_NOT_FOUND(HttpStatus.NOT_FOUND, "BOARD_001", "존재하지 않는 게시글입니다."),
    BOARD_FORBIDDEN(HttpStatus.FORBIDDEN, "BOARD_002", "본인이 작성한 게시글만 수정하거나 삭제할 수 있습니다."),
    BOARD_INVALID_BLOCK(HttpStatus.BAD_REQUEST, "BOARD_003", "본문 블록이 올바르지 않습니다."),
    BOARD_TOO_LONG(HttpStatus.BAD_REQUEST, "BOARD_004", "본문이 너무 깁니다. 글을 나눠서 올려주세요."),
    BOARD_INVALID_CATEGORY(
            HttpStatus.BAD_REQUEST, "BOARD_006", "카테고리는 맛집후기, 레시피, 음식 이야기, 맛집 여행, 추천 중에서 골라주세요."),
    BOARD_EMPTY_CONTENT(HttpStatus.BAD_REQUEST, "BOARD_005", "본문을 입력해주세요. (글, 사진, 동영상 중 하나 이상)"),

    // 파일 업로드
    UPLOAD_EMPTY(HttpStatus.BAD_REQUEST, "UPLOAD_001", "업로드할 파일을 선택해주세요."),
    UPLOAD_UNSUPPORTED_TYPE(
            HttpStatus.BAD_REQUEST, "UPLOAD_002", "사진(jpg, png, gif, webp)이나 동영상(mp4, mov, webm)만 올릴 수 있습니다."),
    UPLOAD_TOO_LARGE(HttpStatus.BAD_REQUEST, "UPLOAD_003", "파일이 너무 큽니다. 사진은 10MB, 동영상은 100MB 까지 올릴 수 있습니다."),
    UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "UPLOAD_004", "파일을 저장하지 못했습니다."),
    UPLOAD_REQUEST_TOO_LARGE(HttpStatus.PAYLOAD_TOO_LARGE, "UPLOAD_005", "요청이 너무 큽니다. 동영상은 100MB 까지 올릴 수 있습니다."),

    // 댓글
    COMMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "COMMENT_001", "존재하지 않는 댓글입니다."),
    COMMENT_FORBIDDEN(HttpStatus.FORBIDDEN, "COMMENT_002", "본인이 작성한 댓글만 수정하거나 삭제할 수 있습니다."),

    // 팔로우
    CANNOT_FOLLOW_SELF(HttpStatus.BAD_REQUEST, "FOLLOW_001", "자기 자신은 팔로우할 수 없습니다."),
    ALREADY_FOLLOWING(HttpStatus.CONFLICT, "FOLLOW_002", "이미 팔로우한 회원입니다."),
    NOT_FOLLOWING(HttpStatus.NOT_FOUND, "FOLLOW_003", "팔로우하지 않은 회원입니다."),

    // 알림
    NOTIFICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "NOTI_001", "존재하지 않는 알림입니다."),

    // 채팅
    CHAT_NOT_CONFIGURED(
            HttpStatus.SERVICE_UNAVAILABLE, "CHAT_001", "채팅 서버가 아직 설정되지 않았습니다. 관리자에게 문의해주세요."),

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
