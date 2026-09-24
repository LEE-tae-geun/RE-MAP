package com.remap.global.exception;

/** 비즈니스 규칙 위반 시 발생시키는 예외. GlobalExceptionHandler 에서 일괄 처리한다. */
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;

    public BusinessException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
