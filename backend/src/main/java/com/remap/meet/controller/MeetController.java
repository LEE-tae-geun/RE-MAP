package com.remap.meet.controller;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.ErrorResponse;
import com.remap.meet.dto.MeetCapacityResponse;
import com.remap.meet.dto.MeetCreateRequest;
import com.remap.meet.dto.MeetDetailResponse;
import com.remap.meet.dto.MeetResponse;
import com.remap.meet.dto.MeetStatusRequest;
import com.remap.meet.dto.MeetUpdateRequest;
import com.remap.meet.service.MeetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 밥친구 모임 API.
 *
 * <p>목록/상세/인원 확인은 로그인 없이 볼 수 있고, 그 외는 로그인이 필요하다. 로그인하지 않은 요청에서는 userId 가 null 로
 * 들어온다.
 */
@RestController
@RequestMapping("/api/meets")
@Tag(name = "Meet", description = "밥친구 모임 API")
public class MeetController {

    private static final int MAX_PAGE_SIZE = 100;

    private final MeetService meetService;

    public MeetController(MeetService meetService) {
        this.meetService = meetService;
    }

    /* ========================== 모임 자체 ========================== */

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "모임 생성", description = "새 밥친구 모임을 만든다. 주최자는 자동으로 첫 참여자가 된다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "생성 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "입력값 오류",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MeetResponse> createMeet(
            @AuthenticationPrincipal Long userId, @Valid @RequestBody MeetCreateRequest request) {

        MeetResponse response = meetService.createMeet(userId, request);

        return ResponseEntity.created(URI.create("/api/meets/" + response.id())).body(response);
    }

    @GetMapping
    @Operation(
            summary = "모임 목록",
            description = "모임을 최신순으로 조회한다. 상태와 검색어로 거를 수 있다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "허용되지 않은 상태 값",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<MeetResponse>> getMeets(
            @Parameter(description = "RECRUITING(진행 중), CLOSED(모집 마감), ALL(전체)", example = "RECRUITING")
                    @RequestParam(defaultValue = "ALL")
                    String status,
            @Parameter(description = "제목이나 장소 검색어", example = "종로")
                    @RequestParam(required = false)
                    String keyword,
            @Parameter(
                            description =
                                    "시/도 (서울, 부산, 대구, 인천, 광주, 대전, 울산, 세종, 경기, 강원, 충북, 충남, 전북, 전남,"
                                            + " 경북, 경남, 제주)",
                            example = "충남")
                    @RequestParam(required = false)
                    String province,
            @Parameter(description = "시/군/구 (장소 안의 단어와 정확히 일치)", example = "천안시")
                    @RequestParam(required = false)
                    String city,
            @Parameter(description = "페이지 번호 (0부터)", example = "0")
                    @RequestParam(defaultValue = "0")
                    int page,
            @Parameter(description = "페이지당 개수 (최대 100)", example = "20")
                    @RequestParam(defaultValue = "20")
                    int size,
            @AuthenticationPrincipal Long userId) {

        return ResponseEntity.ok(
                meetService.getMeets(
                        status, keyword, province, city, safePage(page), safeSize(size), userId));
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "내 모임 목록", description = "내가 주최했거나 참여한 모임을 만날 시간이 늦은 순으로 조회한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<MeetResponse>> getMyMeets(
            @AuthenticationPrincipal Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(meetService.getMyMeets(userId, safePage(page), safeSize(size)));
    }

    @GetMapping("/{meetId}")
    @Operation(summary = "모임 상세 조회", description = "모임 정보와 참여자 목록을 조회한다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MeetDetailResponse> getMeetDetail(
            @Parameter(description = "모임 고유번호", example = "1") @PathVariable Long meetId,
            @AuthenticationPrincipal Long userId) {

        return ResponseEntity.ok(meetService.getMeetDetail(meetId, userId));
    }

    @GetMapping("/{meetId}/capacity")
    @Operation(summary = "모집 인원 확인", description = "정원, 현재 인원, 남은 자리, 모집 상태만 가볍게 조회한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MeetCapacityResponse> getCapacity(@PathVariable Long meetId) {
        return ResponseEntity.ok(meetService.getCapacity(meetId));
    }

    @PutMapping("/{meetId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "모임 수정", description = "모임 정보를 바꾼다. 주최자만 가능하며, 정원은 현재 인원보다 적게 줄일 수 없다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "수정 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "입력값 오류 또는 정원이 현재 인원보다 적음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "403",
                description = "주최자가 아님",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MeetResponse> updateMeet(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long meetId,
            @Valid @RequestBody MeetUpdateRequest request) {

        return ResponseEntity.ok(meetService.updateMeet(userId, meetId, request));
    }

    @DeleteMapping("/{meetId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "모임 삭제", description = "모임과 참여자 기록을 함께 지운다. 주최자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "삭제 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "주최자가 아님",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> deleteMeet(
            @AuthenticationPrincipal Long userId, @PathVariable Long meetId) {

        meetService.deleteMeet(userId, meetId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{meetId}/status")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "모집 마감 / 재개",
            description = "주최자가 모집을 마감하거나 다시 연다. 만날 시간이 지난 모임은 다시 열 수 없다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "변경 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "주최자가 아님",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "409",
                description = "모집 기한이 지나 다시 열 수 없음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MeetResponse> changeStatus(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long meetId,
            @Valid @RequestBody MeetStatusRequest request) {

        return ResponseEntity.ok(
                meetService.changeStatus(
                        userId, meetId, Boolean.TRUE.equals(request.isRecruiting())));
    }

    /* ========================== 참여 / 취소 ========================== */

    @PostMapping("/{meetId}/participants")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "모임 참여", description = "모임에 참여한다. 정원이 찼거나 마감된 모임에는 참여할 수 없다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "참여 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "409",
                description = "이미 참여함 / 정원 초과 / 모집 마감 / 기한 지남 / 요청 몰림",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MeetResponse> joinMeet(
            @AuthenticationPrincipal Long userId, @PathVariable Long meetId) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(meetService.joinMeet(userId, meetId));
    }

    @DeleteMapping("/{meetId}/participants/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "참여 취소", description = "모임 참여를 취소한다. 주최자는 취소할 수 없고 모임을 삭제해야 한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "취소 성공. 갱신된 모임 정보를 돌려준다."),
        @ApiResponse(
                responseCode = "400",
                description = "주최자는 취소할 수 없음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 모임 또는 참여하지 않은 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "409",
                description = "만날 시간이 지난 모임",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MeetResponse> leaveMeet(
            @AuthenticationPrincipal Long userId, @PathVariable Long meetId) {

        return ResponseEntity.ok(meetService.leaveMeet(userId, meetId));
    }

    private int safePage(int page) {
        return Math.max(page, 0);
    }

    private int safeSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }
}
