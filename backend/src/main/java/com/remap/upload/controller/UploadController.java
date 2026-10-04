package com.remap.upload.controller;

import com.remap.global.exception.ErrorResponse;
import com.remap.upload.dto.UploadResponse;
import com.remap.upload.service.FileStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * 사진/동영상 업로드 API. 로그인한 사용자만 쓸 수 있다.
 *
 * <p>게시글을 쓰는 중에 파일을 먼저 올리고, 돌려받은 주소를 게시글 블록에 넣는다.
 */
@RestController
@RequestMapping("/api/uploads")
@Tag(name = "Upload", description = "사진/동영상 업로드 API")
public class UploadController {

    private final FileStorageService storageService;

    public UploadController(FileStorageService storageService) {
        this.storageService = storageService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "사진/동영상 업로드",
            description =
                    "multipart/form-data 의 file 필드로 올린다. 사진(jpg, png, gif, webp) 10MB,"
                            + " 동영상(mp4, mov, webm) 100MB 까지. 종류는 파일 내용으로 판별한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "업로드 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "빈 파일 / 지원하지 않는 종류 / 크기 초과",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "413",
                description = "요청 전체 크기 초과",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<UploadResponse> upload(
            @RequestParam("file") MultipartFile file, @AuthenticationPrincipal Long userId) {

        return ResponseEntity.status(HttpStatus.CREATED).body(storageService.store(file, userId));
    }
}
