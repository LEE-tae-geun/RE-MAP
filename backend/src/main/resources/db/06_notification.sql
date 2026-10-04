-- =====================================================================
-- RE:MAP 알림 / 알림 설정 테이블 추가
--
-- 지금까지 알림은 화면의 목업 데이터뿐이었다. 실제 알림을 쌓고(notification)
-- 회원이 종류별로 켜고 끌 수 있게(notification_setting) 테이블을 추가한다.
-- 기존 테이블은 바꾸지 않으며, 여러 번 실행해도 안전하다. (CREATE TABLE IF NOT EXISTS)
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/06_notification.sql
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 11. notification (알림)
--    내 글에 댓글, 내 모임에 참여, 나를 팔로우 같은 일이 생기면 받는 사람(user_id)에게 쌓인다.
--    문구(message, sub)는 생길 때의 내용을 그대로 저장한다. (나중에 글 제목이 바뀌어도 알림은 그대로)
--    actor_id 는 알림을 일으킨 회원이며, 탈퇴하면 NULL 이 된다.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notification` (
    id          BIGINT UNSIGNED AUTO_INCREMENT COMMENT '알림 고유번호',
    user_id     BIGINT UNSIGNED NOT NULL COMMENT '받는 회원',
    type        VARCHAR(20)     NOT NULL COMMENT 'COMMENT / MEET_JOIN / FOLLOW',
    actor_id    BIGINT UNSIGNED NULL     COMMENT '알림을 일으킨 회원',
    message     VARCHAR(255)    NOT NULL COMMENT '알림 문구',
    sub         VARCHAR(255)    NULL     COMMENT '보조 문구 (댓글 내용, 모임 인원 등)',
    link        VARCHAR(255)    NULL     COMMENT '누르면 이동할 화면 주소',
    is_read     BOOLEAN         NOT NULL DEFAULT FALSE COMMENT '읽음 여부',
    created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '알림 시간',
    PRIMARY KEY (id),
    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_notification_actor
        FOREIGN KEY (actor_id) REFERENCES `user`(id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_notification_user_read (user_id, is_read, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='알림';

-- ---------------------------------------------------------------------
-- 12. notification_setting (알림 설정)
--    회원마다 한 줄. 줄이 없으면 모든 알림을 받는 것으로 본다.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notification_setting` (
    user_id          BIGINT UNSIGNED NOT NULL COMMENT '회원',
    comment_enabled  BOOLEAN NOT NULL DEFAULT TRUE COMMENT '내 글에 댓글 알림',
    meet_enabled     BOOLEAN NOT NULL DEFAULT TRUE COMMENT '내 모임 참여 알림',
    follow_enabled   BOOLEAN NOT NULL DEFAULT TRUE COMMENT '새 팔로워 알림',
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '바꾼 시간',
    PRIMARY KEY (user_id),
    CONSTRAINT fk_notificationsetting_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='알림 설정';
