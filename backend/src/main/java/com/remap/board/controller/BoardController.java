package com.remap.board.controller;

import com.remap.board.dto.BoardCreateRequest;
import com.remap.board.dto.BoardDetailResponse;
import com.remap.board.dto.BoardResponse;
import com.remap.board.dto.BoardSummaryResponse;
import com.remap.board.dto.BoardUpdateRequest;
import com.remap.board.service.BoardService;
import com.remap.global.dto.PageResponse;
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
import java.net.URI;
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

/** 맛집 게시판 API. 목록/상세는 로그인 없이 볼 수 있다. */
@RestController
@RequestMapping("/api/boards")
@Tag(name = "Board", description = "맛집 게시판 API")
public class BoardController {

    private static final int MAX_PAGE_SIZE = 100;

    private final BoardService boardService;

    public BoardController(BoardService boardService) {
        this.boardService = boardService;
    }

    @GetMapping
    @Operation(
            summary = "게시글 목록 / 검색",
            description = "최신 글부터 조회한다. keyword 를 주면 제목, 내용, 작성자 이름에서 찾는다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "조회 성공")})
    public ResponseEntity<PageResponse<BoardSummaryResponse>> getBoards(
            @Parameter(description = "검색어", example = "삼계탕") @RequestParam(required = false)
                    String keyword,
            @Parameter(
                            description =
                                    "카테고리. REVIEW(맛집후기), RECIPE(레시피), STORY(음식 이야기), TRAVEL(맛집 여행),"
                                            + " RECOMMEND(추천). 생략하거나 ALL 이면 전체",
                            example = "RECIPE")
                    @RequestParam(required = false)
                    String category,
            @Parameter(description = "작성자 회원 번호. 주면 그 회원이 쓴 글만 (프로필 화면용)", example = "2")
                    @RequestParam(required = false)
                    Long userId,
            @Parameter(description = "페이지 번호 (0부터)", example = "0")
                    @RequestParam(defaultValue = "0")
                    int page,
            @Parameter(description = "페이지당 개수 (최대 100)", example = "10")
                    @RequestParam(defaultValue = "10")
                    int size) {

        return ResponseEntity.ok(
                boardService.getBoards(keyword, category, userId, safePage(page), safeSize(size)));
    }

    @GetMapping("/following")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "팔로잉 글",
            description = "로그인한 회원이 팔로우하는 사람들의 게시글을 최신순으로 조회한다. keyword, category 는 전체 목록과 같다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<BoardSummaryResponse>> getFollowingBoards(
            @AuthenticationPrincipal Long userId,
            @Parameter(description = "검색어", example = "삼계탕") @RequestParam(required = false)
                    String keyword,
            @Parameter(description = "카테고리. 생략하거나 ALL 이면 전체", example = "RECIPE")
                    @RequestParam(required = false)
                    String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                boardService.getFollowingBoards(
                        userId, keyword, category, safePage(page), safeSize(size)));
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "내가 쓴 글", description = "로그인한 회원이 쓴 게시글을 최신순으로 조회한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<BoardSummaryResponse>> getMyBoards(
            @AuthenticationPrincipal Long userId,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                boardService.getMyBoards(userId, category, safePage(page), safeSize(size)));
    }

    @GetMapping("/{boardId}")
    @Operation(summary = "게시글 상세", description = "게시글과 댓글 목록을 함께 조회한다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<BoardDetailResponse> getBoard(
            @Parameter(description = "게시글 고유번호", example = "1") @PathVariable Long boardId) {

        return ResponseEntity.ok(boardService.getBoard(boardId));
    }

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "게시글 작성", description = "로그인한 회원이 게시글을 쓴다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "작성 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "입력값 오류",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<BoardResponse> createBoard(
            @AuthenticationPrincipal Long userId, @Valid @RequestBody BoardCreateRequest request) {

        BoardResponse response = boardService.createBoard(userId, request);

        return ResponseEntity.created(URI.create("/api/boards/" + response.id())).body(response);
    }

    @PutMapping("/{boardId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "게시글 수정", description = "제목과 내용을 바꾼다. 작성자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "수정 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<BoardResponse> updateBoard(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long boardId,
            @Valid @RequestBody BoardUpdateRequest request) {

        return ResponseEntity.ok(boardService.updateBoard(userId, boardId, request));
    }

    @DeleteMapping("/{boardId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "게시글 삭제", description = "게시글과 달린 댓글을 함께 지운다. 작성자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "삭제 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 게시글",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> deleteBoard(
            @AuthenticationPrincipal Long userId, @PathVariable Long boardId) {

        boardService.deleteBoard(userId, boardId);
        return ResponseEntity.noContent().build();
    }

    private int safePage(int page) {
        return Math.max(page, 0);
    }

    private int safeSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }
}
