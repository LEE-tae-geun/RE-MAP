package com.remap.follow.service;

import com.remap.follow.dto.FollowStatsResponse;
import com.remap.follow.dto.FollowUserResponse;
import com.remap.follow.entity.Follow;
import com.remap.follow.repository.FollowRepository;
import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.notification.entity.NotificationType;
import com.remap.notification.service.NotificationService;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 팔로우 서비스.
 *
 * <p>규칙
 *
 * <ul>
 *   <li>팔로우/언팔로우는 로그인한 사용자만. 팔로우 하는 사람은 항상 토큰의 사용자다.
 *   <li>자기 자신은 팔로우할 수 없다. MySQL 에서는 CASCADE 가 걸린 컬럼에 CHECK 를 쓸 수 없어(ERROR 3823) 이 계층에서 막는다.
 *   <li>같은 사람을 두 번 팔로우할 수 없다. 먼저 확인하고, 동시에 두 번 눌러도 uq_follow_pair 유니크 제약이 막는다.
 *   <li>목록과 수는 누구나 볼 수 있다.
 * </ul>
 */
@Service
@Transactional(readOnly = true)
public class FollowService {

    private final FollowRepository followRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public FollowService(
            FollowRepository followRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.followRepository = followRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /* ========================= 팔로우 / 언팔로우 ========================= */

    @Transactional
    public FollowStatsResponse follow(Long myUserId, Long targetUserId) {

        if (myUserId.equals(targetUserId)) {
            throw new BusinessException(ErrorCode.CANNOT_FOLLOW_SELF);
        }

        User target = findUserOrThrow(targetUserId);
        User me = findUserOrThrow(myUserId);

        if (followRepository.existsPair(myUserId, targetUserId)) {
            throw new BusinessException(ErrorCode.ALREADY_FOLLOWING);
        }

        try {
            followRepository.saveAndFlush(Follow.create(me, target));
        } catch (DataIntegrityViolationException e) {
            // 거의 동시에 두 번 요청한 경우. 유니크 제약이 막은 것을 같은 에러로 안내한다.
            throw new BusinessException(ErrorCode.ALREADY_FOLLOWING);
        }

        FollowStatsResponse stats = statsOf(target, myUserId);

        // 팔로우 받은 사람에게 알림
        notificationService.notify(
                targetUserId,
                NotificationType.FOLLOW,
                myUserId,
                me.getUserName() + "님이 회원님을 팔로우하기 시작했어요.",
                "팔로워 " + stats.followerCount() + "명",
                "/users/" + myUserId);

        return stats;
    }

    @Transactional
    public FollowStatsResponse unfollow(Long myUserId, Long targetUserId) {

        User target = findUserOrThrow(targetUserId);

        Follow follow =
                followRepository
                        .findPair(myUserId, targetUserId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOLLOWING));

        followRepository.delete(follow);
        followRepository.flush();

        return statsOf(target, myUserId);
    }

    /* ============================ 목록 ============================ */

    /** 이 회원을 팔로우하는 사람들. */
    public PageResponse<FollowUserResponse> getFollowers(
            Long userId, int page, int size, Long viewerUserId) {

        findUserOrThrow(userId);

        Page<Follow> follows = followRepository.findFollowers(userId, PageRequest.of(page, size));

        return toUserPage(follows, Follow::getFollower, viewerUserId);
    }

    /** 이 회원이 팔로우하는 사람들. */
    public PageResponse<FollowUserResponse> getFollowings(
            Long userId, int page, int size, Long viewerUserId) {

        findUserOrThrow(userId);

        Page<Follow> follows = followRepository.findFollowings(userId, PageRequest.of(page, size));

        return toUserPage(follows, Follow::getFollowing, viewerUserId);
    }

    /* ============================= 수 ============================= */

    /** 팔로워 수, 팔로잉 수, 보는 사람의 팔로우 여부. */
    public FollowStatsResponse getStats(Long userId, Long viewerUserId) {
        return statsOf(findUserOrThrow(userId), viewerUserId);
    }

    /* ============================ 내부 ============================ */

    private FollowStatsResponse statsOf(User user, Long viewerUserId) {

        boolean isMe = user.getId().equals(viewerUserId);
        boolean isFollowing =
                viewerUserId != null && !isMe && followRepository.existsPair(viewerUserId, user.getId());
        boolean followsMe =
                viewerUserId != null && !isMe && followRepository.existsPair(user.getId(), viewerUserId);

        return new FollowStatsResponse(
                user.getId(),
                user.getUserName(),
                user.getProfileImage(),
                followRepository.countFollowers(user.getId()),
                followRepository.countFollowings(user.getId()),
                isFollowing,
                isMe,
                followsMe);
    }

    /**
     * 목록의 각 사람에 대해 '보는 사람이 팔로우 중인지', '보는 사람을 팔로우 중인지'를 각각 한 번의 쿼리로 채운다.
     *
     * @param pick 팔로워 목록이면 follower, 팔로잉 목록이면 following 을 고른다.
     */
    private PageResponse<FollowUserResponse> toUserPage(
            Page<Follow> follows, Function<Follow, User> pick, Long viewerUserId) {

        List<Long> userIds = follows.getContent().stream().map(f -> pick.apply(f).getId()).toList();

        Set<Long> followedByViewer =
                viewerUserId == null || userIds.isEmpty()
                        ? Set.of()
                        : new HashSet<>(followRepository.findFollowingIdsAmong(viewerUserId, userIds));

        Set<Long> followingViewer =
                viewerUserId == null || userIds.isEmpty()
                        ? Set.of()
                        : new HashSet<>(followRepository.findFollowerIdsAmong(viewerUserId, userIds));

        return PageResponse.from(
                follows.map(
                        f -> {
                            User user = pick.apply(f);
                            return FollowUserResponse.of(
                                    user,
                                    followedByViewer.contains(user.getId()),
                                    followingViewer.contains(user.getId()),
                                    f.getCreatedAt());
                        }));
    }

    private User findUserOrThrow(Long userId) {
        return userRepository
                .findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }
}
