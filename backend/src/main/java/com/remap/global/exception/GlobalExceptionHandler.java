package com.remap.global.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** 컨트롤러 전역 예외 처리. 모든 에러 응답 형식을 ErrorResponse 로 통일한다. */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /** 비즈니스 규칙 위반 (이메일 중복, 비밀번호 불일치 등) */
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusinessException(BusinessException e) {
        ErrorCode errorCode = e.getErrorCode();
        log.warn("BusinessException: {} - {}", errorCode.getCode(), errorCode.getMessage());
        return ResponseEntity.status(errorCode.getStatus()).body(ErrorResponse.of(errorCode));
    }

    /** @Valid 검증 실패 */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleMethodArgumentNotValid(
            MethodArgumentNotValidException e) {
        log.warn("Validation failed: {}", e.getMessage());
        return ResponseEntity.status(ErrorCode.INVALID_INPUT.getStatus())
                .body(ErrorResponse.of(ErrorCode.INVALID_INPUT, e.getBindingResult()));
    }

    /** JSON 파싱 실패 등 요청 본문 자체가 잘못된 경우 */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleHttpMessageNotReadable(
            HttpMessageNotReadableException e) {
        log.warn("Malformed request body: {}", e.getMessage());
        return ResponseEntity.status(ErrorCode.INVALID_REQUEST_BODY.getStatus())
                .body(ErrorResponse.of(ErrorCode.INVALID_REQUEST_BODY));
    }

    /**
     * 비관적 락을 제한 시간 안에 얻지 못한 경우.
     *
     * <p>서버 오류가 아니라 일시적인 혼잡이므로 500 대신 409 로 알려 다시 시도하게 한다.
     */
    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<ErrorResponse> handlePessimisticLockingFailure(
            PessimisticLockingFailureException e) {
        log.warn("Lock not acquired: {}", e.getMessage());
        return ResponseEntity.status(ErrorCode.RESOURCE_BUSY.getStatus())
                .body(ErrorResponse.of(ErrorCode.RESOURCE_BUSY));
    }

    /** 업로드 요청 전체가 설정한 최대 크기(spring.servlet.multipart.max-request-size)를 넘은 경우 */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleMaxUploadSize(MaxUploadSizeExceededException e) {
        log.warn("Upload too large: {}", e.getMessage());
        return ResponseEntity.status(ErrorCode.UPLOAD_REQUEST_TOO_LARGE.getStatus())
                .body(ErrorResponse.of(ErrorCode.UPLOAD_REQUEST_TOO_LARGE));
    }

    /** 업로드 요청에 file 필드가 없는 경우 */
    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<ErrorResponse> handleMissingPart(MissingServletRequestPartException e) {
        return ResponseEntity.status(ErrorCode.UPLOAD_EMPTY.getStatus())
                .body(ErrorResponse.of(ErrorCode.UPLOAD_EMPTY));
    }

    /**
     * 없는 주소나 없는 파일(/uploads/... 등)을 요청한 경우.
     *
     * <p>아래 Exception 처리기에 걸리면 500 이 되므로 404 로 따로 돌려준다.
     */
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResource(NoResourceFoundException e) {
        return ResponseEntity.status(ErrorCode.NOT_FOUND.getStatus())
                .body(ErrorResponse.of(ErrorCode.NOT_FOUND));
    }

    /** 그 외 예상하지 못한 예외 */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleException(Exception e) {
        log.error("Unhandled exception", e);
        return ResponseEntity.status(ErrorCode.INTERNAL_SERVER_ERROR.getStatus())
                .body(ErrorResponse.of(ErrorCode.INTERNAL_SERVER_ERROR));
    }
}
