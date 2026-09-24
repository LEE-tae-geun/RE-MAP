package com.remap.global.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.validation.BindingResult;

/** 모든 에러 응답의 공통 형식. */
@Schema(description = "에러 응답")
@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ErrorResponse(

        @Schema(description = "HTTP 상태 코드", example = "409")
        int status,

        @Schema(description = "에러 코드", example = "USER_001")
        String code,

        @Schema(description = "에러 메시지", example = "이미 사용 중인 이메일입니다.")
        String message,

        @Schema(description = "필드별 검증 실패 목록 (없으면 생략)")
        List<FieldError> errors,

        @Schema(description = "발생 시각")
        LocalDateTime timestamp) {

    @Schema(description = "필드 검증 실패 정보")
    public record FieldError(String field, String message) {
    }

    public static ErrorResponse of(ErrorCode errorCode) {
        return new ErrorResponse(
                errorCode.getStatus().value(),
                errorCode.getCode(),
                errorCode.getMessage(),
                List.of(),
                LocalDateTime.now());
    }

    public static ErrorResponse of(ErrorCode errorCode, BindingResult bindingResult) {
        List<FieldError> fieldErrors =
                bindingResult.getFieldErrors().stream()
                        .map(error -> new FieldError(error.getField(), error.getDefaultMessage()))
                        .toList();

        return new ErrorResponse(
                errorCode.getStatus().value(),
                errorCode.getCode(),
                errorCode.getMessage(),
                fieldErrors,
                LocalDateTime.now());
    }
}
