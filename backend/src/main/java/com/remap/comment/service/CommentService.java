package com.remap.comment.service;

import com.remap.board.entity.Board;
import com.remap.board.repository.BoardRepository;
import com.remap.comment.dto.CommentRequest;
import com.remap.comment.dto.CommentResponse;
import com.remap.comment.entity.Comment;
import com.remap.comment.repository.CommentRepository;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.notification.entity.NotificationType;
import com.remap.notification.service.NotificationService;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 게시글 댓글 서비스.
 *
 * <p>권한 규칙: 조회는 누구나, 작성은 로그인한 사용자, 수정/삭제는 댓글 작성자만. 게시글 작성자라도 남의 댓글은 지울 수 없다.
 */
@Service
@Transactional(readOnly = true)
public class CommentService {

    private final CommentRepository commentRepository;
    private final BoardRepository boardRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public CommentService(
            CommentRepository commentRepository,
            BoardRepository boardRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.commentRepository = commentRepository;
        this.boardRepository = boardRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /** 게시글의 댓글 목록. 없는 게시글이면 빈 목록이 아니라 404 로 알려준다. */
    public List<CommentResponse> getComments(Long boardId) {

        if (!boardRepository.existsById(boardId)) {
            throw new BusinessException(ErrorCode.BOARD_NOT_FOUND);
        }

        return commentRepository.findAllWithUserByBoardId(boardId).stream()
                .map(CommentResponse::from)
                .toList();
    }

    /** 댓글 한 묶음. afterId 다음 댓글부터 size 개. ("더 보기") */
    public List<CommentResponse> getComments(Long boardId, long afterId, int size) {

        if (!boardRepository.existsById(boardId)) {
            throw new BusinessException(ErrorCode.BOARD_NOT_FOUND);
        }

        return commentRepository
                .findPageWithUserByBoardId(boardId, afterId, PageRequest.of(0, size))
                .stream()
                .map(CommentResponse::from)
                .toList();
    }

    @Transactional
    public CommentResponse createComment(Long userId, Long boardId, CommentRequest request) {

        // 존재하지 않는 게시글에는 댓글을 달 수 없다.
        Board board =
                boardRepository
                        .findById(boardId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.BOARD_NOT_FOUND));

        User writer =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        Comment comment = commentRepository.save(Comment.create(board, writer, request.content()));

        // 글쓴이에게 알림 (자기 글에 단 댓글이면 NotificationService 가 건너뛴다)
        notificationService.notify(
                board.getUser().getId(),
                NotificationType.COMMENT,
                writer.getId(),
                writer.getUserName() + "님이 회원님의 글에 댓글을 남겼어요.",
                "\"" + excerpt(request.content()) + "\" · " + board.getTitle(),
                "/blog/" + board.getId());

        return CommentResponse.from(comment);
    }

    @Transactional
    public CommentResponse updateComment(Long userId, Long commentId, CommentRequest request) {

        Comment comment = findCommentOrThrow(commentId);
        validateWriter(comment, userId);

        comment.update(request.content());

        return CommentResponse.from(comment);
    }

    @Transactional
    public void deleteComment(Long userId, Long commentId) {

        Comment comment = findCommentOrThrow(commentId);
        validateWriter(comment, userId);

        commentRepository.delete(comment);
    }

    private static String excerpt(String text) {
        String line = text.replaceAll("\\s+", " ").trim();
        return line.length() <= 40 ? line : line.substring(0, 40) + "…";
    }

    private Comment findCommentOrThrow(Long commentId) {
        return commentRepository
                .findWithUserById(commentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.COMMENT_NOT_FOUND));
    }

    private void validateWriter(Comment comment, Long userId) {
        if (!comment.isWrittenBy(userId)) {
            throw new BusinessException(ErrorCode.COMMENT_FORBIDDEN);
        }
    }
}
