package com.remap.chat.controller;

import com.remap.chat.dto.ChatTokenResponse;
import com.remap.chat.service.ChatService;
import com.remap.global.exception.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 밥친구 채팅 API.
 *
 * <p>메시지는 Firebase 에 있고 이 서버를 거치지 않는다. 이 API 는 Firebase 에 들어갈 수 있는 토큰만 발급한다.
 */
@RestController
@RequestMapping("/api/chat")
@Tag(name = "Chat", description = "밥친구 채팅 (Firebase) API")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping("/token")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "채팅 토큰 발급",
            description =
                    "Firebase 커스텀 토큰을 발급한다. 토큰에는 내가 읽고 쓸 수 있는 모임 채팅방 목록이 들어 있고,"
                            + " Firestore 보안 규칙이 이 목록으로 접근을 막는다. 토큰 유효시간은 1시간이다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "발급 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "503",
                description = "서버에 Firebase 서비스 계정이 설정되지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ChatTokenResponse> issueToken(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok(chatService.issueToken(userId));
    }
}
