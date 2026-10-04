package com.remap.upload.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/** 업로드 결과. url 을 게시글 블록에 그대로 넣는다. */
@Schema(description = "파일 업로드 결과")
public record UploadResponse(
        @Schema(description = "파일 주소. 이 서버 기준 경로다.", example = "/uploads/2026/10/3f2a9c....jpg") String url,
        @Schema(description = "IMAGE 또는 VIDEO", example = "IMAGE") String type,
        @Schema(description = "파일 크기(바이트)", example = "523144") long size) {}
