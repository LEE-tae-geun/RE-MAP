package com.remap.notification.service;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.notification.dto.NotificationResponse;
import com.remap.notification.dto.NotificationSettingDto;
import com.remap.notification.entity.Notification;
import com.remap.notification.entity.NotificationSetting;
import com.remap.notification.entity.NotificationType;
import com.remap.notification.repository.NotificationRepository;
import com.remap.notification.repository.NotificationSettingRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 알림 서비스.
 *
 * <p>알림은 다른 기능(댓글, 모임 참여, 팔로우)이 notify 를 불러서 만든다. 그 기능의 트랜잭션 안에서 함께 저장되므로, 댓글 저장이
 * 실패하면 알림도 남지 않는다.
 *
 * <p>모든 조회/변경은 본인 알림만 대상으로 한다. 남의 알림 번호로 요청하면 존재 자체를 알 수 없도록 "없는 알림"(404)으로 답한다.
 */
@Service
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationSettingRepository settingRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            NotificationSettingRepository settingRepository) {
        this.notificationRepository = notificationRepository;
        this.settingRepository = settingRepository;
    }

    /* ============================ 알림 만들기 ============================ */

    /**
     * 알림을 만든다. 자기 자신이 일으킨 일이거나, 받는 사람이 그 종류를 꺼 두었으면 만들지 않는다.
     *
     * @param recipientId 받는 회원
     * @param actorId 알림을 일으킨 회원
     */
    @Transactional
    public void notify(
            Long recipientId,
            NotificationType type,
            Long actorId,
            String message,
            String sub,
            String link) {

        if (recipientId == null || recipientId.equals(actorId)) {
            return;
        }

        boolean enabled =
                settingRepository.findById(recipientId).map(s -> s.isEnabled(type)).orElse(true);
        if (!enabled) {
            return;
        }

        notificationRepository.save(Notification.create(recipientId, type, actorId, message, sub, link));
    }

    /* ============================== 조회 ============================== */

    public PageResponse<NotificationResponse> getMyNotifications(Long userId, int page, int size) {
        return PageResponse.from(
                notificationRepository
                        .findByUserId(userId, PageRequest.of(page, size))
                        .map(NotificationResponse::from));
    }

    public long countUnread(Long userId) {
        return notificationRepository.countUnread(userId);
    }

    /* ============================ 읽음 / 삭제 ============================ */

    @Transactional
    public void markRead(Long userId, Long notificationId) {
        findMineOrThrow(userId, notificationId).markRead();
    }

    @Transactional
    public int markAllRead(Long userId) {
        return notificationRepository.markAllRead(userId);
    }

    @Transactional
    public void delete(Long userId, Long notificationId) {
        notificationRepository.delete(findMineOrThrow(userId, notificationId));
    }

    /* ============================== 설정 ============================== */

    public NotificationSettingDto getSettings(Long userId) {
        return NotificationSettingDto.from(
                settingRepository.findById(userId).orElseGet(() -> NotificationSetting.defaults(userId)));
    }

    @Transactional
    public NotificationSettingDto updateSettings(Long userId, NotificationSettingDto request) {
        NotificationSetting setting =
                settingRepository.findById(userId).orElseGet(() -> NotificationSetting.defaults(userId));

        setting.update(request.commentEnabled(), request.meetEnabled(), request.followEnabled());

        return NotificationSettingDto.from(settingRepository.save(setting));
    }

    private Notification findMineOrThrow(Long userId, Long notificationId) {
        return notificationRepository
                .findById(notificationId)
                .filter(n -> n.belongsTo(userId))
                .orElseThrow(() -> new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND));
    }
}
