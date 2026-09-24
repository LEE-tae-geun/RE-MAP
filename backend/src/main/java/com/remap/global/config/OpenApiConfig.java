package com.remap.global.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeIn;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger(OpenAPI) 설정.
 *
 * <p>bearerAuth 스킴을 등록해두면 Swagger UI 오른쪽 위 Authorize 버튼으로 Access Token 을 입력할 수 있고, 인증이 필요한 API 도
 * 문서에서 바로 호출해볼 수 있다.
 */
@Configuration
@OpenAPIDefinition(
        info =
                @Info(
                        title = "RE:MAP API",
                        version = "v1",
                        description = "맛집 기반 웹 서비스 RE:MAP 의 REST API 문서"))
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        in = SecuritySchemeIn.HEADER,
        scheme = "bearer",
        bearerFormat = "JWT",
        description = "로그인 API 로 받은 accessToken 값을 입력한다. (Bearer 접두사는 자동으로 붙는다)")
public class OpenApiConfig {}
