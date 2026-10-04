package com.remap.notification.controller;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.ErrorResponse;
import com.remap.notification.dto.NotificationResponse;
import com.remap.notification.dto.NotificationSettingDto;
import com.remap.notification.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 알림 API. 모두 로그인한 본인 알림만 다룬다. */
@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notification", description = "알림 API")
@SecurityRequirement(name = "bearerAuth")
public class NotificationController {

    private static final int MAX_PAGE_SIZE = 100;

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    @Operation(summary = "내 알림 목록", description = "최근 알림부터 조회한다.")
    public ResponseEntity<PageResponse<NotificationResponse>> getMyNotifications(
            @AuthenticationPrincipal Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {

        return ResponseEntity.ok(
                notificationService.getMyNotifications(
                        userId, Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE)));
    }

    @GetMapping("/unread-count")
    @Operation(summary = "읽지 않은 알림 수", description = "헤더의 알림 숫자에 쓴다.")
    public ResponseEntity<Map<String, Long>> countUnread(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok(Map.of("unread_count", notificationService.countUnread(userId)));
    }

    @PatchMapping("/{notificationId}/read")
    @Operation(summary = "알림 하나 읽음")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "읽음 처리"),
        @ApiResponse(
                responseCode = "404",
                description = "없는 알림 (남의 알림 포함)",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> markRead(
            @AuthenticationPrincipal Long userId, @PathVariable Long notificationId) {
        notificationService.markRead(userId, notificationId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    @Operation(summary = "모두 읽음")
    public ResponseEntity<Map<String, Integer>> markAllRead(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok(Map.of("updated", notificationService.markAllRead(userId)));
    }

    @DeleteMapping("/{notificationId}")
    @Operation(summary = "알림 삭제")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "삭제"),
        @ApiResponse(
                responseCode = "404",
                description = "없는 알림 (남의 알림 포함)",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal Long userId, @PathVariable Long notificationId) {
        notificationService.delete(userId, notificationId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/settings")
    @Operation(summary = "알림 설정 조회", description = "한 번도 바꾸지 않았으면 모두 켜진 상태로 돌려준다.")
    public ResponseEntity<NotificationSettingDto> getSettings(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok(notificationService.getSettings(userId));
    }

    @PutMapping("/settings")
    @Operation(summary = "알림 설정 변경", description = "종류별로 받을지 정한다. 끈 종류는 그 뒤로 알림이 쌓이지 않는다.")
    public ResponseEntity<NotificationSettingDto> updateSettings(
            @AuthenticationPrincipal Long userId, @Valid @RequestBody NotificationSettingDto request) {
        return ResponseEntity.ok(notificationService.updateSettings(userId, request));
    }
}
