package com.remap.chat.firebase;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Firebase Authentication 의 커스텀 토큰을 만든다.
 *
 * <p>RE:MAP 로그인(JWT)을 마친 사용자가 Firebase 에도 같은 사람으로 로그인할 수 있게, 서비스 계정 비밀키로 서명한 토큰을 발급한다.
 * 프론트엔드는 이 토큰으로 signInWithCustomToken 을 호출한다.
 *
 * <p>Firebase Admin SDK 를 쓰지 않고 이미 쓰고 있는 jjwt 로 직접 서명한다. 커스텀 토큰은 정해진 형식의 RS256 JWT 이기 때문이다.
 * https://firebase.google.com/docs/auth/admin/create-custom-tokens#create_custom_tokens_using_a_third-party_jwt_library
 *
 * <p>서비스 계정 JSON 파일 경로는 환경변수 FIREBASE_SERVICE_ACCOUNT_PATH 로 받는다. 파일 내용(비밀키)은 소스나 설정 파일에 두지
 * 않는다. 경로가 없으면 isConfigured() 가 false 가 되고 채팅 기능만 꺼진다.
 */
@Component
public class FirebaseCustomTokenIssuer {

    private static final Logger log = LoggerFactory.getLogger(FirebaseCustomTokenIssuer.class);

    private static final String AUDIENCE =
            "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit";

    /** Firebase 가 허용하는 커스텀 토큰 최대 유효시간은 1시간이다. */
    public static final long TOKEN_TTL_SECONDS = 3600;

    private final String clientEmail;
    private final PrivateKey privateKey;

    public FirebaseCustomTokenIssuer(
            ObjectMapper objectMapper,
            @Value("${firebase.service-account-path:}") String serviceAccountPath) {

        String email = null;
        PrivateKey key = null;

        if (serviceAccountPath != null && !serviceAccountPath.isBlank()) {
            try {
                JsonNode json = objectMapper.readTree(Files.readString(Path.of(serviceAccountPath.trim())));
                email = json.path("client_email").asText(null);
                key = parsePrivateKey(json.path("private_key").asText(""));
                log.info("Firebase 채팅 설정을 불러왔습니다. (서비스 계정: {})", email);
            } catch (Exception e) {
                // 비밀키 내용이 로그에 남지 않도록 예외 종류만 남긴다.
                log.warn("Firebase 서비스 계정 파일을 읽지 못해 채팅 기능을 끕니다: {}", e.getClass().getSimpleName());
                email = null;
                key = null;
            }
        }

        this.clientEmail = email;
        this.privateKey = key;
    }

    public boolean isConfigured() {
        return clientEmail != null && privateKey != null;
    }

    /**
     * 커스텀 토큰을 만든다.
     *
     * @param uid Firebase 쪽 사용자 식별자
     * @param claims 보안 규칙에서 request.auth.token.* 으로 읽을 값. 전체 1000바이트 이하여야 한다.
     */
    public String createToken(String uid, Map<String, Object> claims) {
        Instant now = Instant.now();

        return Jwts.builder()
                .header()
                .type("JWT")
                .and()
                .issuer(clientEmail)
                .subject(clientEmail)
                // Firebase 예제와 같이 aud 를 배열이 아닌 문자열 하나로 넣는다.
                .audience()
                .single(AUDIENCE)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(TOKEN_TTL_SECONDS)))
                .claim("uid", uid)
                .claim("claims", claims)
                .signWith(privateKey, Jwts.SIG.RS256)
                .compact();
    }

    /** 서비스 계정 JSON 의 private_key (PKCS#8 PEM) 를 읽는다. */
    private static PrivateKey parsePrivateKey(String pem) throws Exception {
        String base64 =
                pem.replace("-----BEGIN PRIVATE KEY-----", "")
                        .replace("-----END PRIVATE KEY-----", "")
                        .replaceAll("\\s", "");
        byte[] der = Base64.getDecoder().decode(base64);
        return KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(der));
    }
}
