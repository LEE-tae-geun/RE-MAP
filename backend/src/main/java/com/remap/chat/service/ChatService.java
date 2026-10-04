package com.remap.chat.service;

import com.remap.chat.dto.ChatTokenResponse;
import com.remap.chat.firebase.FirebaseCustomTokenIssuer;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.meet.repository.MeetParticipantRepository;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 밥친구 채팅 권한.
 *
 * <p>역할 분리
 *
 * <ul>
 *   <li>MySQL: 모임과 참여자(누가 어느 채팅방에 들어갈 수 있는지)의 원본
 *   <li>Firebase(Firestore): 채팅 메시지만 저장하고 실시간으로 전달
 * </ul>
 *
 * <p>서버는 Firestore 에 직접 쓰지 않는다. 대신 MySQL 의 참여 정보로 "읽을 수 있는 방 / 쓸 수 있는 방" 목록을 계산해 Firebase 커스텀
 * 토큰에 담아 준다. Firestore 보안 규칙이 이 목록(request.auth.token.chat_read / chat_write)을 보고 허용 여부를 정하므로, 참여자가
 * 아닌 사람은 앱을 거치지 않고 Firestore 에 직접 접근해도 메시지를 읽거나 쓸 수 없다.
 *
 * <p>모임 종료 후 정책
 *
 * <ul>
 *   <li>만날 시간 + 3시간까지: 읽기/쓰기 (모임 당일 연락용)
 *   <li>그 후 7일까지: 읽기만 (지난 대화 확인용)
 *   <li>7일이 지나면: 접근 불가
 * </ul>
 */
@Service
@Transactional(readOnly = true)
public class ChatService {

    static final long WRITE_HOURS_AFTER_MEETING = 3;
    static final long READ_DAYS_AFTER_MEETING = 7;

    /** 커스텀 토큰의 claims 는 1000바이트 제한이 있어 방 수를 제한한다. (최근 순) */
    private static final int MAX_ROOMS_IN_TOKEN = 40;

    private final FirebaseCustomTokenIssuer tokenIssuer;
    private final MeetParticipantRepository participantRepository;
    private final UserRepository userRepository;

    public ChatService(
            FirebaseCustomTokenIssuer tokenIssuer,
            MeetParticipantRepository participantRepository,
            UserRepository userRepository) {
        this.tokenIssuer = tokenIssuer;
        this.participantRepository = participantRepository;
        this.userRepository = userRepository;
    }

    public ChatTokenResponse issueToken(Long userId) {

        if (!tokenIssuer.isConfigured()) {
            throw new BusinessException(ErrorCode.CHAT_NOT_CONFIGURED);
        }

        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        LocalDateTime now = LocalDateTime.now();

        List<Long> readable = new ArrayList<>();
        List<Long> writable = new ArrayList<>();

        // 만날 시간이 (지금 - 7일) 이후인 참여 모임만 가져온다. 최근 순.
        for (Object[] row :
                participantRepository.findChatAccessByUserId(
                        userId, now.minusDays(READ_DAYS_AFTER_MEETING))) {

            if (readable.size() >= MAX_ROOMS_IN_TOKEN) {
                break;
            }

            Long meetId = (Long) row[0];
            LocalDateTime meetingAt = (LocalDateTime) row[1];

            readable.add(meetId);
            if (meetingAt.plusHours(WRITE_HOURS_AFTER_MEETING).isAfter(now)) {
                writable.add(meetId);
            }
        }

        String uid = "remap-" + userId;

        // 보안 규칙에서 쓰기 쉽도록 방 번호는 문자열 목록으로 넣는다. (경로 변수 meetId 가 문자열이다)
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("rm_name", user.getUserName());
        claims.put("chat_read", readable.stream().map(String::valueOf).toList());
        claims.put("chat_write", writable.stream().map(String::valueOf).toList());

        return new ChatTokenResponse(
                tokenIssuer.createToken(uid, claims),
                uid,
                user.getUserName(),
                readable,
                writable,
                FirebaseCustomTokenIssuer.TOKEN_TTL_SECONDS);
    }
}
