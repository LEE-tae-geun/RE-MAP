package com.remap.meet.service;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.meet.dto.MeetCapacityResponse;
import com.remap.meet.dto.MeetCreateRequest;
import com.remap.meet.dto.MeetDetailResponse;
import com.remap.meet.dto.MeetResponse;
import com.remap.meet.dto.MeetUpdateRequest;
import com.remap.meet.dto.ParticipantResponse;
import com.remap.meet.entity.Meet;
import com.remap.meet.entity.MeetParticipant;
import com.remap.meet.repository.MeetParticipantRepository;
import com.remap.meet.repository.MeetRepository;
import com.remap.notification.entity.NotificationType;
import com.remap.restaurant.dto.Province;
import com.remap.notification.service.NotificationService;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 밥친구 모임 서비스.
 *
 * <p>권한 규칙
 *
 * <ul>
 *   <li>생성/참여/참여 취소: 로그인한 사용자
 *   <li>수정/삭제/마감/재개: 주최자만
 *   <li>목록/상세/인원 확인: 누구나
 * </ul>
 *
 * <p>모집 규칙
 *
 * <ul>
 *   <li>정원은 주최자를 포함한다. 모임을 만들 때 주최자를 참여자로 함께 저장한다.
 *   <li>정원이 차도 자동으로 마감하지 않는다. 자리가 없어 참여만 막히고, 누가 취소하면 다시 참여할 수 있다.
 *   <li>마감은 주최자가 직접 하거나, 만날 시간이 지나면 저절로 된다.
 * </ul>
 *
 * <p>동시성: 참여/취소/정원 변경은 모임 행에 비관적 락을 건 뒤 인원을 센다. 같은 모임에 대한 요청이 한 줄로 처리되므로 동시에
 * 들어와도 정원을 넘지 않는다. 같은 사람의 중복 참여는 (meet_id, user_id) 유니크 제약이 한 번 더 막는다.
 */
@Service
@Transactional(readOnly = true)
public class MeetService {

    private static final String STATUS_ALL = "ALL";

    private final MeetRepository meetRepository;
    private final MeetParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public MeetService(
            MeetRepository meetRepository,
            MeetParticipantRepository participantRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.meetRepository = meetRepository;
        this.participantRepository = participantRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    /* ========================== 1. 모임 생성 ========================== */

    @Transactional
    public MeetResponse createMeet(Long userId, MeetCreateRequest request) {

        User host = findUserOrThrow(userId);

        Meet meet =
                meetRepository.save(
                        Meet.create(
                                host,
                                request.title(),
                                request.description(),
                                request.location(),
                                request.meetingAt(),
                                request.maxParticipants()));

        // 주최자도 정원에 포함되므로 첫 번째 참여자로 등록한다.
        participantRepository.save(MeetParticipant.create(meet, host));

        return MeetResponse.of(meet, 1, true, now());
    }

    /* ========================= 2. 모임 목록 조회 ========================= */

    /**
     * 모임 목록을 조회한다.
     *
     * @param status RECRUITING(진행 중), CLOSED(모집 마감), ALL(전체)
     * @param keyword 제목이나 장소에 포함된 글자. 없으면 null
     * @param province 시/도 (서울, 충남 ...). 없으면 null
     * @param city 시/군/구 (천안시, 강남구 ...). 없으면 null
     * @param viewerUserId 보는 사람. 로그인하지 않았으면 null
     */
    public PageResponse<MeetResponse> getMeets(
            String status,
            String keyword,
            String province,
            String city,
            int page,
            int size,
            Long viewerUserId) {

        LocalDateTime now = now();

        // 시/도는 표기가 여러 개다 (충남 / 충청남도). 쿼리 자리가 3개라 모자라면 마지막 표기를 반복해서 채운다.
        String[] provincePatterns = {"", "", ""};
        boolean hasProvince = province != null && !province.isBlank();
        if (hasProvince) {
            List<String> prefixes =
                    Province.fromKey(province)
                            .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_PROVINCE))
                            .addressPrefixes();
            for (int i = 0; i < provincePatterns.length; i++) {
                provincePatterns[i] = escapeLike(prefixes.get(Math.min(i, prefixes.size() - 1))) + " %";
            }
        }

        boolean hasCity = city != null && !city.isBlank();
        String cityWord = hasCity ? escapeLike(city.trim()) : "";

        Page<Meet> meets =
                meetRepository.search(
                        normalizeStatus(status),
                        toLikePattern(keyword),
                        now,
                        hasProvince,
                        provincePatterns[0],
                        provincePatterns[1],
                        provincePatterns[2],
                        hasCity,
                        "% " + cityWord + " %",
                        "% " + cityWord,
                        PageRequest.of(page, size));

        return toPageResponse(meets, viewerUserId, now);
    }

    /** 내가 주최했거나 참여한 모임. */
    public PageResponse<MeetResponse> getMyMeets(Long userId, int page, int size) {

        Page<Meet> meets = meetRepository.findJoinedByUserId(userId, PageRequest.of(page, size));

        return toPageResponse(meets, userId, now());
    }

    /* ========================= 3. 모임 상세 조회 ========================= */

    public MeetDetailResponse getMeetDetail(Long meetId, Long viewerUserId) {

        Meet meet =
                meetRepository
                        .findWithHostById(meetId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.MEET_NOT_FOUND));

        Long hostId = meet.getHost().getId();

        List<ParticipantResponse> participants =
                participantRepository.findAllWithUserByMeetId(meetId).stream()
                        .map(participant -> ParticipantResponse.of(participant, hostId))
                        .toList();

        boolean joined =
                viewerUserId != null
                        && participants.stream().anyMatch(p -> p.userId().equals(viewerUserId));

        return MeetDetailResponse.of(
                MeetResponse.of(meet, participants.size(), joined, now()), participants);
    }

    /* ========================= 8. 모집 인원 확인 ========================= */

    public MeetCapacityResponse getCapacity(Long meetId) {

        Meet meet =
                meetRepository
                        .findWithHostById(meetId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.MEET_NOT_FOUND));

        long count = participantRepository.countByMeetId(meetId);

        return MeetCapacityResponse.from(MeetResponse.of(meet, count, false, now()));
    }

    /* ========================== 4. 모임 수정 ========================== */

    @Transactional
    public MeetResponse updateMeet(Long userId, Long meetId, MeetUpdateRequest request) {

        // 정원을 줄이는 동안 누가 참여하면 정원보다 인원이 많아질 수 있어 락을 건다.
        Meet meet = findMeetForUpdateOrThrow(meetId);
        validateHost(meet, userId);

        long count = participantRepository.countByMeetId(meetId);

        if (request.maxParticipants() < count) {
            throw new BusinessException(ErrorCode.MAX_BELOW_CURRENT);
        }

        meet.update(
                request.title(),
                request.description(),
                request.location(),
                request.meetingAt(),
                request.maxParticipants());

        return MeetResponse.of(meet, count, true, now());
    }

    /* ========================== 5. 모임 삭제 ========================== */

    @Transactional
    public void deleteMeet(Long userId, Long meetId) {

        Meet meet = findMeetForUpdateOrThrow(meetId);
        validateHost(meet, userId);

        // FK 에 ON DELETE CASCADE 가 걸려 있지만, 순서를 분명히 하려고 참여자를 먼저 지운다.
        participantRepository.deleteByMeetId(meetId);
        meetRepository.delete(meet);
    }

    /* ========================== 6. 모임 참여 ========================== */

    @Transactional
    public MeetResponse joinMeet(Long userId, Long meetId) {

        // 이 줄에서 다른 참여 요청이 끝날 때까지 기다린다. 이후 인원 계산은 다른 요청과 겹치지 않는다.
        Meet meet = findMeetForUpdateOrThrow(meetId);
        LocalDateTime now = now();

        if (participantRepository.existsByMeetIdAndUserId(meetId, userId)) {
            throw new BusinessException(ErrorCode.ALREADY_JOINED_MEET);
        }

        if (meet.isPastDeadline(now)) {
            throw new BusinessException(ErrorCode.MEET_DEADLINE_PASSED);
        }

        if (!meet.isRecruiting()) {
            throw new BusinessException(ErrorCode.MEET_CLOSED);
        }

        long count = participantRepository.countByMeetId(meetId);

        if (count >= meet.getMaxParticipants()) {
            throw new BusinessException(ErrorCode.MEET_FULL);
        }

        User user = findUserOrThrow(userId);

        try {
            participantRepository.saveAndFlush(MeetParticipant.create(meet, user));
        } catch (DataIntegrityViolationException e) {
            // 락 덕분에 일어날 일은 없지만, 유니크 제약이 마지막으로 막은 경우도 같은 에러로 안내한다.
            throw new BusinessException(ErrorCode.ALREADY_JOINED_MEET);
        }

        // 주최자에게 알림
        notificationService.notify(
                meet.getHost().getId(),
                NotificationType.MEET_JOIN,
                userId,
                user.getUserName() + "님이 '" + meet.getTitle() + "' 모임에 참여했어요.",
                "현재 " + (count + 1) + "/" + meet.getMaxParticipants() + "명",
                "/meetups/" + meetId);

        return MeetResponse.of(meet, count + 1, true, now);
    }

    /* ========================== 7. 참여 취소 ========================== */

    @Transactional
    public MeetResponse leaveMeet(Long userId, Long meetId) {

        Meet meet = findMeetForUpdateOrThrow(meetId);
        LocalDateTime now = now();

        // 주최자가 빠지면 주인 없는 모임이 되므로 취소 대신 삭제하도록 안내한다.
        if (meet.isHostedBy(userId)) {
            throw new BusinessException(ErrorCode.HOST_CANNOT_LEAVE);
        }

        MeetParticipant participant =
                participantRepository
                        .findByMeetIdAndUserId(meetId, userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.NOT_JOINED_MEET));

        // 이미 만난 모임의 참여 기록은 남겨둔다.
        if (meet.isPastDeadline(now)) {
            throw new BusinessException(ErrorCode.MEET_DEADLINE_PASSED);
        }

        participantRepository.delete(participant);
        participantRepository.flush();

        return MeetResponse.of(meet, participantRepository.countByMeetId(meetId), false, now);
    }

    /* ==================== 9, 10. 모집 마감 / 재개 ==================== */

    /**
     * 주최자가 모집을 마감하거나 다시 연다.
     *
     * <p>만날 시간이 지난 모임은 다시 열 수 없다. 다시 모으려면 모임 수정으로 만날 시간을 바꿔야 한다.
     */
    @Transactional
    public MeetResponse changeStatus(Long userId, Long meetId, boolean isRecruiting) {

        Meet meet = findMeetForUpdateOrThrow(meetId);
        validateHost(meet, userId);

        LocalDateTime now = now();

        if (isRecruiting && meet.isPastDeadline(now)) {
            throw new BusinessException(ErrorCode.MEET_DEADLINE_PASSED);
        }

        meet.changeRecruiting(isRecruiting);

        return MeetResponse.of(meet, participantRepository.countByMeetId(meetId), true, now);
    }

    /* ============================ 내부 ============================ */

    private PageResponse<MeetResponse> toPageResponse(
            Page<Meet> meets, Long viewerUserId, LocalDateTime now) {

        List<Long> meetIds = meets.getContent().stream().map(Meet::getId).toList();

        Map<Long, Long> counts = countParticipantsOf(meetIds);
        Set<Long> joinedIds = findJoinedIds(viewerUserId, meetIds);

        return PageResponse.from(
                meets.map(
                        meet ->
                                MeetResponse.of(
                                        meet,
                                        counts.getOrDefault(meet.getId(), 0L),
                                        joinedIds.contains(meet.getId()),
                                        now)));
    }

    /** 여러 모임의 인원을 한 번의 쿼리로 센다. */
    private Map<Long, Long> countParticipantsOf(List<Long> meetIds) {
        Map<Long, Long> counts = new HashMap<>();

        if (meetIds.isEmpty()) {
            return counts;
        }

        for (Object[] row : participantRepository.countByMeetIds(meetIds)) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    private Set<Long> findJoinedIds(Long userId, List<Long> meetIds) {
        if (userId == null || meetIds.isEmpty()) {
            return Set.of();
        }
        return new HashSet<>(participantRepository.findJoinedMeetIds(userId, meetIds));
    }

    private Meet findMeetForUpdateOrThrow(Long meetId) {
        return meetRepository
                .findByIdForUpdate(meetId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MEET_NOT_FOUND));
    }

    private User findUserOrThrow(Long userId) {
        return userRepository
                .findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }

    /** 저장된 주최자와 요청한 사용자를 대조한다. 컨트롤러가 넘긴 값을 그대로 믿지 않는다. */
    private void validateHost(Meet meet, Long userId) {
        if (!meet.isHostedBy(userId)) {
            throw new BusinessException(ErrorCode.MEET_FORBIDDEN);
        }
    }

    /** 상태 파라미터를 RECRUITING / CLOSED / ALL 중 하나로 맞춘다. 그 외 값은 입력 오류다. */
    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            return STATUS_ALL;
        }

        String upper = status.trim().toUpperCase(Locale.ROOT);

        if (!upper.equals(STATUS_ALL) && !upper.equals("RECRUITING") && !upper.equals("CLOSED")) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return upper;
    }

    /** LIKE 검색 패턴을 만든다. %, _ 를 글자 그대로 찾도록 '!' 로 이스케이프한다. */
    private String toLikePattern(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return null;
        }

        return "%" + escapeLike(keyword.trim()) + "%";
    }

    /** LIKE 에서 %, _ 를 글자 그대로 찾도록 '!' 로 이스케이프한다. */
    private static String escapeLike(String value) {
        return value.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }

    private LocalDateTime now() {
        return LocalDateTime.now();
    }
}
