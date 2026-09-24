package com.remap.global.jwt;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.remap.global.exception.ErrorCode;
import com.remap.global.exception.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

/**
 * 인증되지 않은 사용자가 보호된 API 에 접근했을 때 401 을 응답한다.
 *
 * <p>이 설정이 없으면 Spring Security 기본 동작으로 403 이 내려가고 본문도 비어 있어서, 클라이언트가 "로그인이 필요하다"는 것을 구분하기
 * 어렵다. 응답 형식은 다른 에러와 동일하게 ErrorResponse 를 사용한다.
 */
@Component
public class JwtAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    public JwtAuthenticationEntryPoint(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException)
            throws IOException {

        ErrorCode errorCode = ErrorCode.UNAUTHORIZED;

        response.setStatus(errorCode.getStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());

        objectMapper.writeValue(response.getWriter(), ErrorResponse.of(errorCode));
    }
}
