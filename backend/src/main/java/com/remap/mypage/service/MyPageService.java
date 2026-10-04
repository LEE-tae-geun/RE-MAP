package com.remap.mypage.service;

import com.remap.board.content.BoardContent;
import com.remap.board.repository.BoardRepository;
import com.remap.comment.repository.CommentRepository;
import com.remap.follow.repository.FollowRepository;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.map.repository.MapRestaurantRepository;
import com.remap.meet.repository.MeetParticipantRepository;
import com.remap.mypage.dto.ActivityResponse;
import com.remap.mypage.dto.ActivityType;
import com.remap.mypage.dto.MyPageResponse;
import com.remap.mypage.dto.MyPageStats;
import com.remap.review.repository.ReviewRepository;
import com.remap.user.dto.UserInfoResponse;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 마이페이지 서비스.
 *
 * <p>로그인한 본인 정보만 다룬다. 회원 번호를 요청 값으로 받지 않고 토큰의 사용자 번호만 쓰므로 남의 마이페이지를 볼 방법이 없다.
 *
 * <p>현재 DB 에 있는 데이터만 모은다. 닉네임 컬럼은 따로 없어 본명(user_name)을 그대로 쓰고, 맛집 저장은 저장 시간 컬럼이 없어
 * 최근 활동에 넣지 않는다.
 *
 * <p>쿼리 수는 회원 1, 숫자 6, 최근 활동 5 로 활동 양과 관계없이 일정하다. 최근 활동은 종류별로 최신 N건만 가져와 합친 뒤 시간순으로
 * 자른다.
 */
@Service
@Transactional(readOnly = true)
public class MyPageService {

    /** 최근 활동으로 보여줄 개수 */
    private static final int RECENT_LIMIT = 10;

    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final MapRestaurantRepository mapRestaurantRepository;
    private final MeetParticipantRepository meetParticipantRepository;
    private final BoardRepository boardRepository;
    private final CommentRepository commentRepository;
    private final FollowRepository followRepository;

    public MyPageService(
            UserRepository userRepository,
            ReviewRepository reviewRepository,
            MapRestaurantRepository mapRestaurantRepository,
            MeetParticipantRepository meetParticipantRepository,
            BoardRepository boardRepository,
            CommentRepository commentRepository,
            FollowRepository followRepository) {
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
        this.mapRestaurantRepository = mapRestaurantRepository;
        this.meetParticipantRepository = meetParticipantRepository;
        this.boardRepository = boardRepository;
        this.commentRepository = commentRepository;
        this.followRepository = followRepository;
    }

    public MyPageResponse getMyPage(Long userId) {

        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        MyPageStats stats =
                new MyPageStats(
                        reviewRepository.countByUserId(userId),
                        mapRestaurantRepository.countDistinctRestaurantsByUserId(userId),
                        meetParticipantRepository.countByUserId(userId),
                        boardRepository.countByUserId(userId),
                        followRepository.countFollowers(userId),
                        followRepository.countFollowings(userId));

        return new MyPageResponse(UserInfoResponse.from(user), stats, recentActivities(userId));
    }

    /** 종류별 최신 활동을 모아 시간순으로 정렬한 뒤 앞에서부터 자른다. */
    private List<ActivityResponse> recentActivities(Long userId) {

        Pageable top = PageRequest.of(0, RECENT_LIMIT);
        List<ActivityResponse> activities = new ArrayList<>();

        reviewRepository
                .findByUserId(userId, top)
                .forEach(
                        r ->
                                activities.add(
                                        ActivityResponse.of(
                                                ActivityType.REVIEW,
                                                r.getRestaurant().getId(),
                                                r.getRestaurant().getName(),
                                                r.getContent(),
                                                r.getCreatedAt())));

        boardRepository
                .findByUserId(userId, top)
                .forEach(
                        b ->
                                activities.add(
                                        ActivityResponse.of(
                                                ActivityType.BOARD,
                                                b.getId(),
                                                b.getTitle(),
                                                BoardContent.plainText(b.getContent()),
                                                b.getCreatedAt())));

        commentRepository
                .findRecentByUserId(userId, top)
                .forEach(
                        c ->
                                activities.add(
                                        ActivityResponse.of(
                                                ActivityType.COMMENT,
                                                c.getBoard().getId(),
                                                c.getBoard().getTitle(),
                                                c.getContent(),
                                                c.getCreatedAt())));

        meetParticipantRepository
                .findRecentByUserId(userId, top)
                .forEach(
                        p ->
                                activities.add(
                                        ActivityResponse.of(
                                                p.getMeet().isHostedBy(userId)
                                                        ? ActivityType.MEET_HOST
                                                        : ActivityType.MEET_JOIN,
                                                p.getMeet().getId(),
                                                p.getMeet().getTitle(),
                                                p.getMeet().getLocation(),
                                                p.getJoinedAt())));

        followRepository
                .findFollowings(userId, top)
                .forEach(
                        f ->
                                activities.add(
                                        ActivityResponse.of(
                                                ActivityType.FOLLOW,
                                                f.getFollowing().getId(),
                                                f.getFollowing().getUserName(),
                                                null,
                                                f.getCreatedAt())));

        return activities.stream()
                .sorted(
                        Comparator.comparing(
                                        ActivityResponse::createdAt,
                                        Comparator.nullsLast(Comparator.naturalOrder()))
                                .reversed())
                .limit(RECENT_LIMIT)
                .toList();
    }
}
