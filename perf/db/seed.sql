-- =====================================================================
-- 성능 측정용 대량 데이터 (remap_perf 전용)
--
-- 절대 실제 개발 DB(remap)에 실행하지 않는다. perf/db/setup.sh 가
-- remap_perf 를 새로 만들고 schema.sql -> 이 파일 순서로 실행한다.
--
-- 같은 데이터가 매번 똑같이 만들어지도록 RAND(시드) 대신 n 으로 계산한다.
-- 최적화 전/후 측정은 반드시 같은 데이터로 해야 비교가 의미 있다.
--
-- 모든 회원의 비밀번호: perf1234!
-- 측정용 메인 계정: perf1@remap.test (id=1, 데이터가 가장 많은 "헤비 유저")
-- =====================================================================

SET NAMES utf8mb4;
SET SESSION cte_max_recursion_depth = 1000000;

-- 1 ~ 100000 숫자 테이블
DROP TEMPORARY TABLE IF EXISTS seq;
CREATE TEMPORARY TABLE seq (n INT PRIMARY KEY);
INSERT INTO seq (n)
WITH RECURSIVE s(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM s WHERE n < 100000)
SELECT n FROM s;

-- ---------------------------------------------------------------------
-- user 1,000
-- ---------------------------------------------------------------------
INSERT INTO `user` (id, email, password, user_name, created_at)
SELECT n,
       CONCAT('perf', n, '@remap.test'),
       '$2a$10$svgNeJkmvbjbTglNp0NYG.nXi1mmN92HNh8QogIqlTAStnunNQmJu',
       CONCAT('사용자', n),
       NOW() - INTERVAL n HOUR
FROM seq WHERE n <= 1000;

-- ---------------------------------------------------------------------
-- restaurant 5,000 (서울 일대 좌표에 고르게 분포)
-- ---------------------------------------------------------------------
INSERT INTO restaurant (id, name, category, address, latitude, longitude, description,
                        phone, open_hours, price_range, source, created_by, created_at)
SELECT n,
       CONCAT(ELT(1 + n % 7, '한식당', '스시', '파스타', '쌀국수', '카페', '디저트', '분식'), ' ', n, '호점'),
       ELT(1 + n % 7, '한식', '일식', '양식', '아시안', '카페', '디저트', '기타'),
       CONCAT('서울 ', ELT(1 + n % 8, '종로구', '마포구', '강남구', '송파구', '용산구', '성동구', '서초구', '영등포구'),
              ' 테스트로 ', n),
       37.4500000 + (n * 7919 % 20000) / 100000,
       126.8000000 + (n * 104729 % 35000) / 100000,
       CONCAT('성능 측정용 샘플 맛집 ', n, '번입니다. 대표 메뉴와 분위기 설명이 들어가는 자리입니다.'),
       CONCAT('02-', LPAD(n % 10000, 4, '0'), '-', LPAD(n * 13 % 10000, 4, '0')),
       '11:00 - 21:00',
       ELT(1 + n % 4, '1만원 미만', '1만원대', '2만원대', '5만원 이상'),
       'SAMPLE',
       1 + n % 1000,
       NOW() - INTERVAL n MINUTE
FROM seq WHERE n <= 5000;

-- ---------------------------------------------------------------------
-- review 50,000 (앞쪽 맛집일수록 리뷰가 많게 치우침: 인기 맛집 재현)
-- ---------------------------------------------------------------------
INSERT INTO review (user_id, restaurant_id, rating, content, created_at)
SELECT 1 + (n * 7) % 1000,
       1 + FLOOR(POW((n * 2654435761 % 100000) / 100000, 2) * 5000),
       1 + n % 5,
       CONCAT('리뷰 ', n, ': 음식이 맛있고 서비스도 괜찮았어요. 다음에 또 방문할게요.'),
       NOW() - INTERVAL n MINUTE
FROM seq WHERE n <= 50000;

UPDATE restaurant r
JOIN (SELECT restaurant_id, ROUND(AVG(rating), 1) a, COUNT(*) c FROM review GROUP BY restaurant_id) x
  ON x.restaurant_id = r.id
SET r.avg_rating = x.a, r.review_count = x.c;

-- ---------------------------------------------------------------------
-- board 10,000
-- ---------------------------------------------------------------------
INSERT INTO board (id, user_id, category, title, content, created_at)
SELECT n,
       1 + n % 1000,
       ELT(1 + n % 5, 'REVIEW', 'RECIPE', 'STORY', 'TRAVEL', 'RECOMMEND'),
       CONCAT('맛집 후기 ', n, ' - ', ELT(1 + n % 4, '삼계탕', '파스타', '초밥', '떡볶이'), ' 먹고 왔어요'),
       CONCAT('{"format":"blocks","blocks":[{"type":"text","text":"',
              REPEAT('오늘 다녀온 곳을 소개합니다. 분위기도 좋고 음식도 훌륭했어요. ', 8),
              '"},{"type":"youtube","video_id":"dQw4w9WgXcQ"}]}'),
       NOW() - INTERVAL n MINUTE
FROM seq WHERE n <= 10000;

-- ---------------------------------------------------------------------
-- comment 50,000 (최신 글일수록 댓글이 많게 치우침)
-- ---------------------------------------------------------------------
INSERT INTO comment (board_id, user_id, content, created_at)
SELECT 1 + FLOOR(POW((n * 2654435761 % 100000) / 100000, 2) * 10000),
       1 + (n * 13) % 1000,
       CONCAT('댓글 ', n, ': 저도 가봤는데 정말 맛있더라고요!'),
       NOW() - INTERVAL n SECOND
FROM seq WHERE n <= 50000;

-- ---------------------------------------------------------------------
-- map 3,000 (2/3 공개) + map_restaurant 지도당 10곳 = 30,000
-- ---------------------------------------------------------------------
INSERT INTO map (id, user_id, title, is_public, created_at)
SELECT n, 1 + n % 1000, CONCAT('나만의 맛집 지도 ', n), n % 3 <> 0, NOW() - INTERVAL n MINUTE
FROM seq WHERE n <= 3000;

INSERT INTO map_restaurant (restaurant_id, map_id, user_id)
SELECT 1 + (m.id * 13 + k.n * 101) % 5000, m.id, m.user_id
FROM map m
JOIN seq k ON k.n <= 10;

-- ---------------------------------------------------------------------
-- follow: 모든 회원이 20명씩 + 메인 계정(1)은 추가로 200명 팔로우
-- ---------------------------------------------------------------------
INSERT INTO follow (follower_id, following_id, created_at)
SELECT 1 + (n - 1) % 1000,
       1 + ((n - 1) % 1000 + (FLOOR((n - 1) / 1000) + 1) * 37) % 1000,
       NOW() - INTERVAL n MINUTE
FROM seq WHERE n <= 20000;

INSERT IGNORE INTO follow (follower_id, following_id, created_at)
SELECT 1, n, NOW() - INTERVAL n MINUTE FROM seq WHERE n BETWEEN 2 AND 201;

-- ---------------------------------------------------------------------
-- meet 2,000 (과거~미래 60일) + 참여자 (주최자 + 2~4명)
-- ---------------------------------------------------------------------
INSERT INTO meet (id, host_id, title, description, location, meeting_at, max_participants,
                  is_recruiting, created_at)
SELECT n,
       1 + n % 1000,
       CONCAT('같이 ', ELT(1 + n % 4, '삼계탕', '파스타', '초밥', '떡볶이'), ' 드실 분 ', n),
       '맛있는 거 같이 먹어요. 편하게 신청해 주세요.',
       CONCAT('서울 ', ELT(1 + n % 8, '종로구', '마포구', '강남구', '송파구', '용산구', '성동구', '서초구', '영등포구')),
       NOW() + INTERVAL (n % 60 - 10) DAY,
       4 + n % 6,
       n % 5 <> 0,
       NOW() - INTERVAL n HOUR
FROM seq WHERE n <= 2000;

INSERT INTO meet_participant (meet_id, user_id, joined_at)
SELECT id, host_id, created_at FROM meet;

INSERT IGNORE INTO meet_participant (meet_id, user_id, joined_at)
SELECT m.id, 1 + (m.host_id + k.n * 97) % 1000, m.created_at + INTERVAL k.n HOUR
FROM meet m
JOIN seq k ON k.n <= LEAST(2 + m.id % 3, m.max_participants - 2);  -- 메인 계정 자리 1개는 남긴다

-- 메인 계정은 모임 40개에 참여
INSERT IGNORE INTO meet_participant (meet_id, user_id, joined_at)
SELECT n * 7, 1, NOW() - INTERVAL n HOUR FROM seq WHERE n <= 40;

-- ---------------------------------------------------------------------
-- notification 50,000 (메인 계정에 1,000개)
-- ---------------------------------------------------------------------
INSERT INTO notification (user_id, type, actor_id, message, sub, link, is_read, created_at)
SELECT IF(n <= 1000, 1, 1 + n % 1000),
       ELT(1 + n % 3, 'COMMENT', 'MEET_JOIN', 'FOLLOW'),
       1 + (n * 31) % 1000,
       CONCAT('사용자', 1 + (n * 31) % 1000, '님이 ', ELT(1 + n % 3, '댓글을 남겼어요', '모임에 참여했어요', '팔로우했어요')),
       NULL,
       ELT(1 + n % 3, CONCAT('/blog/', 1 + n % 10000), CONCAT('/meetups/', 1 + n % 2000), CONCAT('/users/', 1 + n % 1000)),
       n % 4 = 0,
       NOW() - INTERVAL n MINUTE
FROM seq WHERE n <= 50000;

DROP TEMPORARY TABLE seq;

ANALYZE TABLE `user`, restaurant, review, board, comment, map, map_restaurant, follow, meet,
              meet_participant, notification;
