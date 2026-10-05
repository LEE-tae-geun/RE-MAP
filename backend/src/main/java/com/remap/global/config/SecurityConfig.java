package com.remap.global.config;

import com.remap.global.jwt.JwtAuthenticationEntryPoint;
import com.remap.global.jwt.JwtAuthenticationFilter;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * 보안 설정.
 *
 * <p>인증 방식은 JWT Access Token 이며, 세션을 사용하지 않는다(STATELESS).
 *
 * <p>접근 정책
 *
 * <ul>
 *   <li>로그인 없이 접근 가능: 회원가입, 로그인, 맛집 조회(GET), Swagger 문서
 *   <li>로그인 필요: 그 외 모든 API (내 정보 조회, 맛집 등록 등)
 * </ul>
 *
 * <p>조회는 열고 쓰기는 막는 형태이므로, 새 도메인을 추가할 때도 HTTP 메서드를 함께 지정해서 permitAll 목록에 넣는다.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;

    /** 프론트엔드 개발 서버 주소. 필요하면 환경변수 CORS_ALLOWED_ORIGINS 로 바꾼다. */
    private final List<String> allowedOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint,
            @Value("${cors.allowed-origins:http://localhost:5173,http://localhost:3000}")
                    List<String> allowedOrigins) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.jwtAuthenticationEntryPoint = jwtAuthenticationEntryPoint;
        this.allowedOrigins = allowedOrigins;
    }

    /**
     * CORS 설정.
     *
     * <p>개발 중에는 Vite 프록시(/api -> localhost:8080)를 쓰기 때문에 브라우저 입장에서 같은 출처가 되어 이 설정이 동작할 일이
     * 없다. 프록시 없이 프론트엔드가 백엔드를 직접 호출하는 경우를 위해 열어둔다.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }

    /** 비밀번호 암호화/검증에 사용한다. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(
                        session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // 인증 실패 시 403 대신 401 + ErrorResponse 형식으로 응답한다.
                .exceptionHandling(
                        handler -> handler.authenticationEntryPoint(jwtAuthenticationEntryPoint))
                .authorizeHttpRequests(
                        auth ->
                                auth
                                        // --- 로그인 없이 접근 가능 ---
                                        .requestMatchers(
                                                HttpMethod.POST,
                                                "/api/users/signup",
                                                "/api/users/login")
                                        .permitAll()
                                        // 맛집 탐색/상세조회는 비로그인 사용자도 볼 수 있어야 한다.
                                        // 등록(POST)은 아래 anyRequest 규칙에 걸려 인증이 필요하다.
                                        // 카카오 장소 검색은 카카오 API 사용량이 걸려 있어 로그인이 필요하다.
                                        // 아래 맛집 조회 공개 규칙보다 먼저 둔다.
                                        .requestMatchers("/api/restaurants/kakao-search")
                                        .authenticated()
                                        .requestMatchers(
                                                HttpMethod.GET,
                                                "/api/restaurants",
                                                "/api/restaurants/**")
                                        .permitAll()
                                        // 내 지도 관련 경로는 로그인이 필요하다.
                                        // 아래 공개 지도 규칙(/api/maps/*)보다 먼저 확인해야
                                        // /api/maps/me 가 공개로 빠지지 않는다.
                                        .requestMatchers(
                                                "/api/maps/me", "/api/maps/me/**", "/api/maps/following")
                                        .authenticated()
                                        // 지도 상세는 공개 지도라면 누구나 볼 수 있다.
                                        // 비공개 여부는 서비스 계층에서 다시 확인한다.
                                        .requestMatchers(HttpMethod.GET, "/api/maps/*")
                                        .permitAll()
                                        // 내 모임 목록은 로그인이 필요하다. 아래 공개 규칙보다 먼저 둔다.
                                        .requestMatchers("/api/meets/me", "/api/meets/me/**")
                                        .authenticated()
                                        // 모임 목록/상세/인원 확인은 누구나 볼 수 있다.
                                        // 생성, 참여, 수정, 삭제는 아래 /api/** 규칙에 걸려 로그인이 필요하다.
                                        .requestMatchers(
                                                HttpMethod.GET,
                                                "/api/meets",
                                                "/api/meets/*",
                                                "/api/meets/*/capacity")
                                        .permitAll()
                                        // 내가 쓴 글은 로그인이 필요하다. 아래 공개 규칙보다 먼저 둔다.
                                        .requestMatchers("/api/boards/me", "/api/boards/following")
                                        .authenticated()
                                        // 게시글 목록/상세와 댓글 목록은 누구나 볼 수 있다.
                                        // 작성, 수정, 삭제는 아래 /api/** 규칙에 걸려 로그인이 필요하다.
                                        .requestMatchers(
                                                HttpMethod.GET,
                                                "/api/boards",
                                                "/api/boards/*",
                                                "/api/boards/*/comments")
                                        .permitAll()
                                        // 메인 화면 요약(숫자)은 누구나 볼 수 있다.
                                        .requestMatchers(HttpMethod.GET, "/api/home/summary")
                                        .permitAll()
                                        // 팔로워/팔로잉 목록과 수는 누구나 볼 수 있다.
                                        // 팔로우/언팔로우는 아래 /api/** 규칙에 걸려 로그인이 필요하다.
                                        .requestMatchers(
                                                HttpMethod.GET,
                                                "/api/users/*/followers",
                                                "/api/users/*/followings",
                                                "/api/users/*/follow-stats")
                                        .permitAll()
                                        .requestMatchers(
                                                "/swagger-ui/**",
                                                "/swagger-ui.html",
                                                "/v3/api-docs/**")
                                        .permitAll()
                                        // --- 나머지 API 는 로그인 필요 ---
                                        .requestMatchers("/api/**")
                                        .authenticated()
                                        // --- API 가 아닌 요청은 프론트엔드 정적 파일이다 ---
                                        // 배포 시 React 빌드 결과를 같은 서버에서 서비스하므로
                                        // index.html, js, css 와 React Router 경로를 열어둔다.
                                        // 보호 대상은 위의 /api/** 이고, 화면 자체는 로그인
                                        // 여부에 따라 프론트엔드가 안내를 보여준다.
                                        .anyRequest()
                                        .permitAll())

                // 토큰 검사 필터를 아이디/비밀번호 인증 필터 앞에 둔다.
                .addFilterBefore(
                        jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
