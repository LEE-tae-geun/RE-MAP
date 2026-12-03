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
import org.springframework.web.bind.annotation.RequestParam;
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

    /** 한 번에 가져올 수 있는 댓글 수 상한. 다른 목록 API 의 max-page-size 와 같다. */
    private static final int MAX_PAGE_SIZE = 100;

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping("/boards/{boardId}/comments")
    @Operation(
            summary = "댓글 목록",
            description =
                    "게시글의 댓글을 작성 순으로 조회한다. 로그인 없이 호출할 수 있다. size 를 주면 after(댓글 id) 다음부터 size 개만"
                            + " 돌려준다. (게시글 상세에 처음 20개가 들어 있고, '더 보기' 는 마지막 댓글 id 를 after 로 넘긴다)"
                            + " size 를 안 주면 전부 돌려준다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<List<CommentResponse>> getComments(
            @Parameter(description = "게시글 고유번호", example = "1") @PathVariable Long boardId,
            @Parameter(description = "이 댓글 id 다음부터. 처음이면 생략", example = "120")
                    @RequestParam(required = false)
                    Long after,
            @Parameter(description = "가져올 개수 (1~100). 생략하면 전부", example = "20")
                    @RequestParam(required = false)
                    Integer size) {

        if (size == null) {
            return ResponseEntity.ok(commentService.getComments(boardId));
        }

        long afterId = after == null ? 0 : Math.max(after, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        return ResponseEntity.ok(commentService.getComments(boardId, afterId, safeSize));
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
