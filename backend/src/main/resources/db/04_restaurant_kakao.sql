-- =====================================================================
-- RE:MAP 맛집 테이블에 카카오맵 연동 컬럼 추가
--
-- 사용자가 맛집을 등록할 때 카카오맵에서 실제로 존재하는 식당인지 확인하고,
-- 카카오 장소 id 로 같은 가게가 두 번 등록되지 않게 막기 위한 변경이다.
--
-- 이미 운영 중인 remap DB 에 1회만 실행한다.
-- (MySQL 은 ADD COLUMN IF NOT EXISTS 를 지원하지 않아 두 번 실행하면 "Duplicate column" 오류가 난다)
-- schema.sql 로 처음부터 만드는 경우에는 이미 포함되어 있어 실행하지 않는다.
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/04_restaurant_kakao.sql
-- =====================================================================

SET NAMES utf8mb4;

-- 기존 행은 모두 SQL 스크립트로 넣은 샘플이라 source 기본값 SAMPLE 로 채워진다.
ALTER TABLE restaurant
    ADD COLUMN kakao_place_id  VARCHAR(20)  NULL COMMENT '카카오 장소 id' AFTER id,
    ADD COLUMN kakao_category  VARCHAR(100) NULL COMMENT '카카오 원본 분류 (예: 음식점 > 한식 > 삼계탕)' AFTER category,
    ADD COLUMN kakao_place_url VARCHAR(255) NULL COMMENT '카카오맵 장소 링크' AFTER image_url,
    ADD COLUMN source          VARCHAR(20)  NOT NULL DEFAULT 'SAMPLE' COMMENT 'SAMPLE / USER / KAKAO_SEED' AFTER review_count,
    ADD COLUMN created_by      BIGINT UNSIGNED NULL COMMENT '등록한 회원 (탈퇴하면 NULL)' AFTER source,
    ADD CONSTRAINT uq_restaurant_kakao_place UNIQUE (kakao_place_id),
    ADD CONSTRAINT fk_restaurant_created_by
        FOREIGN KEY (created_by) REFERENCES `user`(id) ON DELETE SET NULL ON UPDATE CASCADE;
