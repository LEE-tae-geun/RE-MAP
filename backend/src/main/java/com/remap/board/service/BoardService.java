package com.remap.board.service;

import com.remap.board.content.BoardContent;
import com.remap.board.dto.BoardBlockRequest;
import com.remap.board.dto.BoardCreateRequest;
import com.remap.board.dto.BoardDetailResponse;
import com.remap.board.dto.BoardResponse;
import com.remap.board.dto.BoardSummaryResponse;
import com.remap.board.dto.BoardUpdateRequest;
import com.remap.board.entity.Board;
import com.remap.board.entity.BoardCategory;
import com.remap.board.repository.BoardRepository;
import com.remap.comment.dto.CommentResponse;
import com.remap.comment.repository.CommentRepository;
import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.upload.service.FileStorageService;
import com.remap.upload.service.MediaKind;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 맛집 게시판 서비스.
 *
 * <p>권한 규칙: 목록/상세는 누구나, 작성은 로그인한 사용자, 수정/삭제는 작성자만. 작성자 확인은 저장된 작성자와 요청한 사용자를
 * 대조하는 방식으로 이 계층에서 한다.
 */
@Service
@Transactional(readOnly = true)
public class BoardService {

    /** board.content 는 TEXT(65,535바이트)다. 여유를 두고 이보다 크면 받지 않는다. */
    private static final int MAX_CONTENT_BYTES = 60_000;

    /** 유튜브 영상 id 는 영문/숫자/-/_ 11자리다. */
    private static final Pattern YOUTUBE_ID = Pattern.compile("^[A-Za-z0-9_-]{11}$");

    /** 게시글 상세에 함께 담는 댓글 수. 화면의 '더 보기' 한 번에 받는 수와 같다. */
    private static final int FIRST_COMMENT_PAGE = 20;

    /** FULLTEXT 검색어를 만들 때 자르는 기준. 글자(\p{L}), 결합 문자(\p{M}), 숫자(\p{N}) 가 아닌 것. */
    private static final Pattern NON_WORD = Pattern.compile("[^\\p{L}\\p{M}\\p{N}]+");

    private final BoardRepository boardRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;
    private final FileStorageService storageService;

    /**
     * 게시글 검색에 FULLTEXT 인덱스를 쓸지. MySQL 에서는 켠다(기본값).
     * dev 프로파일의 H2 는 MATCH ... AGAINST 를 몰라서 끈다. 끄면 예전처럼 LIKE 로만 찾는다.
     */
    private final boolean fullTextSearchEnabled;

    public BoardService(
            BoardRepository boardRepository,
            CommentRepository commentRepository,
            UserRepository userRepository,
            FileStorageService storageService,
            @Value("${board.search.fulltext:true}") boolean fullTextSearchEnabled) {
        this.boardRepository = boardRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.fullTextSearchEnabled = fullTextSearchEnabled;
    }

    /* ======================== 목록 / 검색 ======================== */

    /**
     * 게시글 목록. 검색어가 있으면 제목, 내용, 작성자 이름에서 찾는다.
     *
     * <p>쿼리 수: 게시글+작성자 1번, 전체 개수 1번, 댓글 수 1번. 페이지 크기와 관계없이 일정하다.
     */
    public PageResponse<BoardSummaryResponse> getBoards(
            String keyword, String category, int page, int size) {
        return getBoards(keyword, category, null, page, size);
    }

    /**
     * 게시글 목록. userId 를 주면 그 회원이 쓴 글만 본다. (다른 사람 프로필의 '글' 탭)
     *
     * <p>없는 회원이면 404 로 알려준다. 빈 목록으로 돌려주면 탈퇴한 회원인지 글이 없는 회원인지 알 수 없다.
     */
    public PageResponse<BoardSummaryResponse> getBoards(
            String keyword, String category, Long userId, int page, int size) {

        if (userId != null && !userRepository.existsById(userId)) {
            throw new BusinessException(ErrorCode.USER_NOT_FOUND);
        }

        Page<Board> boards =
                searchBoards(keyword, categoryOrNull(category), userId, PageRequest.of(page, size));

        return toSummaryPage(boards);
    }

    /**
     * 게시글 검색. 검색어에 두 글자 이상 단어가 있으면 FULLTEXT 인덱스로, 아니면 LIKE 로 찾는다. 결과는 어느 쪽이든 같다.
     *
     * <p>FULLTEXT 쪽 쿼리 수: 글 id+전체 개수 1번, 게시글/작성자 1번. 결과가 없으면 1번으로 끝난다.
     */
    private Page<Board> searchBoards(
            String keyword, BoardCategory category, Long userId, Pageable pageable) {

        String like = toLikePattern(keyword);
        String fullText = fullTextSearchEnabled ? toFullTextQuery(keyword) : null;

        if (fullText == null) {
            return boardRepository.search(like, category, userId, pageable);
        }

        String categoryCode = category == null ? null : category.name();

        List<Object[]> rows =
                boardRepository.searchPageByFullText(
                        fullText, like, categoryCode, userId, pageable.getPageSize(), pageable.getOffset());

        if (rows.isEmpty()) {
            // 이 페이지에 글이 없다. 첫 페이지면 0건이고, 마지막 페이지를 넘어간 요청이면 개수만 따로 센다.
            long total =
                    pageable.getOffset() == 0
                            ? 0
                            : boardRepository.countByFullText(fullText, like, categoryCode, userId);
            return new PageImpl<>(List.of(), pageable, total);
        }

        long total = ((Number) rows.get(0)[1]).longValue();
        List<Long> ids = rows.stream().map(row -> ((Number) row[0]).longValue()).toList();

        return new PageImpl<>(boardRepository.findAllWithUserByIdIn(ids), pageable, total);
    }

    /** 내가 팔로우하는 사람들의 글. 검색어와 카테고리는 전체 목록과 같은 방식으로 거른다. */
    public PageResponse<BoardSummaryResponse> getFollowingBoards(
            Long userId, String keyword, String category, int page, int size) {

        Page<Board> boards =
                boardRepository.searchFollowing(
                        userId, toLikePattern(keyword), categoryOrNull(category), PageRequest.of(page, size));

        return toSummaryPage(boards);
    }

    /** 내가 쓴 글. */
    public PageResponse<BoardSummaryResponse> getMyBoards(
            Long userId, String category, int page, int size) {

        BoardCategory filter = categoryOrNull(category);
        PageRequest pageable = PageRequest.of(page, size);

        return toSummaryPage(
                filter == null
                        ? boardRepository.findByUserId(userId, pageable)
                        : boardRepository.findByUserIdAndCategory(userId, filter, pageable));
    }

    /* =========================== 상세 =========================== */

    /**
     * 게시글 상세와 처음 댓글 FIRST_COMMENT_PAGE 개. 나머지는 화면이 댓글 목록 API(after/size)로 이어서 받는다.
     *
     * <p>예전에는 댓글을 전부 담았다. 인기 글(댓글 498개)은 응답이 87KB 라 본문까지 늦게 떴다.
     *
     * <p>쿼리: 게시글 1번 + 댓글 1번. 댓글이 한 묶음보다 적으면 그게 전부라 개수를 따로 세지 않고, 꽉 찼을 때만 1번 더 센다.
     */
    public BoardDetailResponse getBoard(Long boardId) {

        Board board = findBoardOrThrow(boardId);

        List<CommentResponse> comments =
                commentRepository
                        .findPageWithUserByBoardId(boardId, 0L, PageRequest.of(0, FIRST_COMMENT_PAGE))
                        .stream()
                        .map(CommentResponse::from)
                        .toList();

        long commentCount =
                comments.size() < FIRST_COMMENT_PAGE
                        ? comments.size()
                        : commentRepository.countByBoardId(boardId);

        return BoardDetailResponse.of(BoardResponse.from(board), commentCount, comments);
    }

    /* =========================== 작성 =========================== */

    @Transactional
    public BoardResponse createBoard(Long userId, BoardCreateRequest request) {

        User writer =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        String content = buildContent(request.content(), request.blocks());

        // 카테고리는 필수다. (비어 있으면 @NotBlank 검증에서 먼저 막힌다)
        BoardCategory category = parseCategory(request.category());

        Board board =
                boardRepository.save(Board.create(writer, category, request.title(), content));

        return BoardResponse.from(board);
    }

    /* =========================== 수정 =========================== */

    @Transactional
    public BoardResponse updateBoard(Long userId, Long boardId, BoardUpdateRequest request) {

        Board board = findBoardOrThrow(boardId);
        validateWriter(board, userId);

        board.update(parseCategory(request.category()), request.title(), buildContent(request.content(), request.blocks()));

        return BoardResponse.from(board);
    }

    /* =========================== 삭제 =========================== */

    @Transactional
    public void deleteBoard(Long userId, Long boardId) {

        Board board = findBoardOrThrow(boardId);
        validateWriter(board, userId);

        // FK 에 ON DELETE CASCADE 가 걸려 있지만, 순서를 분명히 하려고 댓글을 먼저 지운다.
        commentRepository.deleteByBoardId(boardId);
        boardRepository.delete(board);
    }

    /* =========================== 내부 =========================== */

    /**
     * 요청 본문을 저장 형식(블록 JSON)으로 만든다.
     *
     * <p>blocks 가 있으면 블록을 검사해서 쓰고, 없으면 content(글만)를 글 블록 하나로 만든다.
     *
     * <ul>
     *   <li>text: 빈 글 블록은 버린다
     *   <li>image / video: POST /api/uploads 로 이 서버에 실제로 올린 파일만 받는다. 외부 주소나 종류가 다른 파일은 거부
     *   <li>youtube: 영상 id 형식(11자리)만 받는다. 화면은 이 id 로만 퍼가기 주소를 만든다
     * </ul>
     */
    private String buildContent(String content, List<BoardBlockRequest> requested) {

        List<BoardContent.Block> blocks = new ArrayList<>();

        if (requested != null && !requested.isEmpty()) {
            for (BoardBlockRequest b : requested) {
                BoardContent.Block block = toBlock(b);
                if (block != null) {
                    blocks.add(block);
                }
            }
        } else if (content != null && !content.isBlank()) {
            blocks.add(BoardContent.Block.text(content.trim()));
        }

        if (blocks.isEmpty()) {
            throw new BusinessException(ErrorCode.BOARD_EMPTY_CONTENT);
        }

        String json = BoardContent.toJson(blocks);
        if (json.getBytes(StandardCharsets.UTF_8).length > MAX_CONTENT_BYTES) {
            throw new BusinessException(ErrorCode.BOARD_TOO_LONG);
        }
        return json;
    }

    /** 블록 하나를 검사한다. 비어 있는 글 블록이면 null (버림) */
    private BoardContent.Block toBlock(BoardBlockRequest b) {
        String type = b.type().trim().toLowerCase();
        String caption = blankToNull(b.caption());

        switch (type) {
            case BoardContent.TEXT -> {
                String text = b.text() == null ? "" : b.text().strip();
                return text.isEmpty() ? null : BoardContent.Block.text(text);
            }
            case BoardContent.IMAGE -> {
                requireStored(b.url(), MediaKind.Category.IMAGE);
                return new BoardContent.Block(BoardContent.IMAGE, null, b.url(), null, caption);
            }
            case BoardContent.VIDEO -> {
                requireStored(b.url(), MediaKind.Category.VIDEO);
                return new BoardContent.Block(BoardContent.VIDEO, null, b.url(), null, caption);
            }
            case BoardContent.YOUTUBE -> {
                if (b.videoId() == null || !YOUTUBE_ID.matcher(b.videoId()).matches()) {
                    throw new BusinessException(ErrorCode.BOARD_INVALID_BLOCK);
                }
                return new BoardContent.Block(BoardContent.YOUTUBE, null, null, b.videoId(), caption);
            }
            default -> throw new BusinessException(ErrorCode.BOARD_INVALID_BLOCK);
        }
    }

    private void requireStored(String url, MediaKind.Category category) {
        if (!storageService.isStoredMedia(url, category)) {
            throw new BusinessException(ErrorCode.BOARD_INVALID_BLOCK);
        }
    }

    private static BoardCategory parseCategory(String code) {
        return BoardCategory.fromCode(code)
                .orElseThrow(() -> new BusinessException(ErrorCode.BOARD_INVALID_CATEGORY));
    }

    /** 목록 조회용. 비어 있거나 ALL 이면 전체(null) */
    private static BoardCategory categoryOrNull(String code) {
        if (code == null || code.isBlank() || code.trim().equalsIgnoreCase("ALL")) {
            return null;
        }
        return parseCategory(code);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private PageResponse<BoardSummaryResponse> toSummaryPage(Page<Board> boards) {

        Map<Long, Long> counts =
                countCommentsOf(boards.getContent().stream().map(Board::getId).toList());

        return PageResponse.from(
                boards.map(
                        board ->
                                BoardSummaryResponse.of(
                                        board, counts.getOrDefault(board.getId(), 0L))));
    }

    private Map<Long, Long> countCommentsOf(List<Long> boardIds) {
        Map<Long, Long> counts = new HashMap<>();

        if (boardIds.isEmpty()) {
            return counts;
        }

        for (Object[] row : commentRepository.countByBoardIds(boardIds)) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    private Board findBoardOrThrow(Long boardId) {
        return boardRepository
                .findWithUserById(boardId)
                .orElseThrow(() -> new BusinessException(ErrorCode.BOARD_NOT_FOUND));
    }

    private void validateWriter(Board board, Long userId) {
        if (!board.isWrittenBy(userId)) {
            throw new BusinessException(ErrorCode.BOARD_FORBIDDEN);
        }
    }

    /** LIKE 검색 패턴을 만든다. %, _ 를 글자 그대로 찾도록 '!' 로 이스케이프한다. */
    private String toLikePattern(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return null;
        }

        String escaped =
                keyword.trim().replace("!", "!!").replace("%", "!%").replace("_", "!_");

        return "%" + escaped + "%";
    }

    /**
     * FULLTEXT 불리언 검색어를 만든다. 예) "삼계탕 1" → +삼계 +계탕
     *
     * <p>검색어를 글자/숫자가 아닌 문자(공백, 기호)로 쪼갠 뒤, 각 조각의 두 글자 묶음(ngram)을 모두 필수(+)로 건다.
     *
     * <ul>
     *   <li>ngram 인덱스는 두 글자 단위(ngram_token_size=2)라 한 글자 조각은 인덱스로 찾을 수 없다. 그래서 뺀다.
     *   <li>기호를 빼는 이유: " + - * ( ) 같은 불리언 연산자를 사용자가 넣어도 쿼리 문법이 깨지지 않게 하고,
     *       "C++" 처럼 기호만 다른 글자를 인덱스 조건으로 걸었다가 놓치는 일을 막는다.
     *   <li>"삼계탕" 을 그대로 넘기지 않고 삼계, 계탕 으로 나누는 이유: ngram 파서는 여러 글자 단어를 "두 글자 묶음이 이 순서로
     *       붙어 있는지" 확인하는 구문 검색으로 바꾸는데, 이 확인이 비싸다. (글 1만 개 중 2,500개 일치: 42ms → 15ms)
     *       붙어 있는지는 뒤의 LIKE 가 어차피 다시 확인한다.
     *   <li>조건을 느슨하게 해도 괜찮은 이유: 이 조건은 후보를 좁힐 뿐이고, 원래 LIKE 를 후보에 다시 건다.
     *       "검색어가 들어 있는 글" 은 반드시 이 조건도 만족하므로 결과는 그대로다.
     * </ul>
     *
     * @return 쓸 조각이 하나도 없으면 null. (예: "맛", "C++") 이때는 LIKE 로 찾는다.
     */
    static String toFullTextQuery(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return null;
        }

        Set<String> bigrams = new LinkedHashSet<>();

        for (String part : NON_WORD.split(keyword.trim())) {
            int[] chars = part.codePoints().toArray();
            for (int i = 0; i + 1 < chars.length; i++) {
                bigrams.add(new String(chars, i, 2));
            }
        }

        if (bigrams.isEmpty()) {
            return null;
        }

        StringBuilder query = new StringBuilder();
        for (String bigram : bigrams) {
            query.append(query.isEmpty() ? "+" : " +").append(bigram);
        }
        return query.toString();
    }
}
