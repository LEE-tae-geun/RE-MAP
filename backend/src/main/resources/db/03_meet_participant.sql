-- =====================================================================
-- RE:MAP 밥친구 모임 참여자 테이블 추가
--
-- 이미 운영 중인 remap DB 에 meet_participant 테이블만 추가한다.
-- 기존 테이블과 데이터는 건드리지 않으며, 여러 번 실행해도 안전하다.
-- (schema.sql 로 처음부터 만드는 경우에는 이미 포함되어 있어 필요 없다)
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/03_meet_participant.sql
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. 참여자 테이블
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `meet_participant` (
    id          BIGINT UNSIGNED AUTO_INCREMENT COMMENT '참여 고유번호',
    meet_id     BIGINT UNSIGNED NOT NULL COMMENT '모임',
    user_id     BIGINT UNSIGNED NOT NULL COMMENT '참여자',
    joined_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '참여 시간',
    PRIMARY KEY (id),
    CONSTRAINT fk_meetparticipant_meet
        FOREIGN KEY (meet_id) REFERENCES `meet`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_meetparticipant_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT uq_meet_participant UNIQUE (meet_id, user_id),
    INDEX idx_meetparticipant_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='밥친구 모임 참여자';

-- ---------------------------------------------------------------------
-- 2. 기존 모임의 주최자를 참여자로 등록
--    주최자도 정원에 포함되므로, 이 테이블이 생기기 전에 만든 모임도
--    주최자가 첫 참여자로 들어가 있어야 인원이 맞는다.
--    이미 등록되어 있으면 유니크 제약에 걸려 건너뛴다.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO `meet_participant` (meet_id, user_id)
SELECT id, host_id FROM `meet`;

-- ---------------------------------------------------------------------
-- 3. 샘플 모임 날짜를 미래로 옮기기
--    data.sql 의 샘플 모임 2건은 만날 시간이 이미 지나 참여할 수 없다.
--    시연을 위해 제목이 같은 샘플만 날짜를 옮긴다. 직접 만든 모임은 바뀌지 않는다.
-- ---------------------------------------------------------------------
UPDATE `meet` SET meeting_at = '2026-11-21 12:00:00'
WHERE title = '종로 삼계탕 같이 드실 분' AND meeting_at < NOW();

UPDATE `meet` SET meeting_at = '2026-11-28 18:30:00'
WHERE title = '오마카세 벙개' AND meeting_at < NOW();
