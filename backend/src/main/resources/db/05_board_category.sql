-- =====================================================================
-- RE:MAP 블로그 게시글 카테고리 추가
--
-- 글을 맛집후기 / 레시피 / 음식 이야기 / 맛집 여행 / 추천 으로 나누기 위한 컬럼이다.
-- 값은 영문 코드로 저장하고 화면 이름은 앱이 붙인다.
--   REVIEW(맛집후기) / RECIPE(레시피) / STORY(음식 이야기) / TRAVEL(맛집 여행) / RECOMMEND(추천)
--
-- 이미 운영 중인 remap DB 에 1회만 실행한다. (두 번 실행하면 "Duplicate column" 오류)
-- 기존 글은 기본값 REVIEW(맛집후기)로 채워진다.
-- schema.sql 로 처음부터 만드는 경우에는 이미 포함되어 있어 실행하지 않는다.
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/05_board_category.sql
-- =====================================================================

SET NAMES utf8mb4;

ALTER TABLE board
    ADD COLUMN category VARCHAR(20) NOT NULL DEFAULT 'REVIEW' COMMENT '카테고리' AFTER user_id,
    ADD INDEX idx_board_category (category);
