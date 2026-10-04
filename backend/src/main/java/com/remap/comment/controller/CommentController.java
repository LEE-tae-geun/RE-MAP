package com.remap.comment.controller;

import com.remap.comment.dto.CommentRequest;
import com.remap.comment.dto.CommentResponse;
import com.remap.comment.service.CommentService;
import com.remap.global.exception.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 댓글 API.
 *
 * <p>댓글은 게시글에 속하므로 작성과 목록 조회는 게시글 하위 경로를 쓰고, 개별 댓글을 대상으로 하는 수정/삭제는 /api/comments 를 쓴다.
 * 리뷰 API 와 같은 구조다.
 */
@RestController
@RequestMapping("/api")
@Tag(name = "Comment", description = "게시글 댓글 API")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping("/boards/{boardId}/comments")
    @Operation(summary = "댓글 목록", description = "게시글의 댓글을 작성 순으로 조회한다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<List<CommentResponse>> getComments(
            @Parameter(description = "게시글 고유번호", example = "1") @PathVariable Long boardId) {

        return ResponseEntity.ok(commentService.getComments(boardId));
    }

    @PostMapping("/boards/{boardId}/comments")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "댓글 작성", description = "게시글에 댓글을 단다. 로그인이 필요하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "작성 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "입력값 오류",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CommentResponse> createComment(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long boardId,
            @Valid @RequestBody CommentRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(commentService.createComment(userId, boardId, request));
    }

    @PutMapping("/comments/{commentId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "댓글 수정", description = "댓글 내용을 바꾼다. 작성자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "수정 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 댓글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 댓글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CommentResponse> updateComment(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long commentId,
            @Valid @RequestBody CommentRequest request) {

        return ResponseEntity.ok(commentService.updateComment(userId, commentId, request));
    }

    @DeleteMapping("/comments/{commentId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "댓글 삭제", description = "댓글을 지운다. 작성자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "삭제 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 댓글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 댓글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> deleteComment(
            @AuthenticationPrincipal Long userId, @PathVariable Long commentId) {

        commentService.deleteComment(userId, commentId);
        return ResponseEntity.noContent().build();
    }
}
