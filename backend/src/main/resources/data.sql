-- =====================================================================
-- RE:MAP data.sql (샘플/초기 데이터)
-- schema.sql 실행 이후에 실행한다.
-- 주의: password 값은 실제 사용 불가능한 더미 문자열이다.
--       (BCrypt 해시 형태만 흉내낸 예시이며, 이 값으로는 로그인할 수 없다.)
-- created_at 은 모두 DEFAULT CURRENT_TIMESTAMP 를 사용하므로 별도 지정하지 않는다.
--
-- 이 파일은 UTF-8 로 저장되어 있다. 한국어 Windows 의 mysql 클라이언트는
-- 기본 문자셋이 cp949 라서 그대로 실행하면 한글이 깨지거나 ERROR 1366 이
-- 발생하므로, 아래 SET NAMES 로 연결 문자셋을 맞춘다.
-- =====================================================================

SET NAMES utf8mb4;

-- 1. user
INSERT INTO `user` (id, email, password, user_name, profile_image) VALUES
(1, 'kim.food@example.com',  '$2a$10$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH0', '김민준', NULL),
(2, 'lee.blog@example.com',  '$2a$10$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH1', '이서연', NULL),
(3, 'park.map@example.com',  '$2a$10$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH2', '박지훈', NULL),
(4, 'choi.meet@example.com', '$2a$10$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH3', '최수아', NULL),
(5, 'admin@remap.com',       '$2a$10$DUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASHDUMMYHASH4', '관리자', NULL);

-- 2. restaurant
INSERT INTO `restaurant` (id, name, category, address, latitude, longitude) VALUES
(1, '한옥집 삼계탕',      '한식', '서울 종로구 삼계탕길 12', 37.5730000, 126.9850000),
(2, '오사카 라멘',        '일식', '서울 마포구 홍대로 34',   37.5563000, 126.9236000),
(3, '청담 스시오마카세',  '일식', '서울 강남구 청담동 56',   37.5240000, 127.0530000),
(4, '홍대 부대찌개',      '한식', '서울 마포구 와우산로 78', 37.5540000, 126.9250000),
(5, '이태원 타코',        '양식', '서울 용산구 이태원로 90', 37.5340000, 126.9940000);

-- 3. board (블로그 게시글)
INSERT INTO `board` (id, user_id, title, content) VALUES
(1, 2, '종로 삼계탕 맛집 탐방기', '오늘은 종로에 있는 한옥집 삼계탕을 다녀왔습니다. 국물이 진하고...'),
(2, 3, '홍대 라멘 투어', '홍대 근처 라멘집을 돌아다니며 비교해봤어요. 그중 오사카 라멘이...'),
(3, 1, '청담동 오마카세 후기', '큰맘 먹고 다녀온 청담 스시오마카세 후기입니다...');

-- 4. comment (게시글 작성자가 아닌 다른 사용자도 댓글을 달 수 있음을 보여주는 데이터)
INSERT INTO `comment` (id, board_id, user_id, content) VALUES
(1, 1, 1, '저도 가보고 싶네요!'),
(2, 1, 3, '정확한 위치가 어디인가요?'),
(3, 2, 2, '라멘 리스트 정리 감사합니다 :)'),
(4, 3, 4, '가격대가 궁금해요, 1인당 얼마정도 하나요?');

-- 5. map (나만의 맛집 지도)
INSERT INTO `map` (id, user_id, title, is_public) VALUES
(1, 1, '내가 사랑하는 한식 맛집', TRUE),
(2, 2, '홍대 데이트 코스', TRUE),
(3, 3, '나만 알고 싶은 맛집', FALSE);

-- 6. map_restaurant (동일 restaurant_id + map_id + user_id 조합 중복 없도록 유의)
INSERT INTO `map_restaurant` (restaurant_id, map_id, user_id) VALUES
(1, 1, 1),
(3, 1, 1),
(2, 2, 2),
(4, 2, 2),
(5, 3, 3);

-- 7. follow (자기 자신 팔로우 없음, 중복 조합 없음)
INSERT INTO `follow` (id, follower_id, following_id) VALUES
(1, 1, 2),
(2, 1, 3),
(3, 3, 2),
(4, 4, 1),
(5, 5, 1);

-- 8. review
INSERT INTO `review` (id, user_id, restaurant_id, rating, content) VALUES
(1, 2, 1, 5, '국물이 진하고 인삼향이 좋아요. 최고의 삼계탕집!'),
(2, 3, 1, 4, '가격 대비 만족스러웠습니다.'),
(3, 3, 2, 4, '라멘 국물이 진하고 면발도 쫄깃해요.'),
(4, 1, 3, 5, '오마카세 퀄리티가 정말 좋았습니다. 재방문 의사 있어요.');

-- 9. meet (밥친구 모임)
INSERT INTO `meet` (id, host_id, title, description, location, meeting_at, max_participants, is_recruiting) VALUES
(1, 4, '종로 삼계탕 같이 드실 분', '여름 보양식 같이 먹어요! 초면 환영합니다.', '서울 종로구 삼계탕길 12', '2026-11-21 12:00:00', 4, TRUE),
(2, 2, '오마카세 벙개', '청담 오마카세 같이 가실 분 구합니다. 2인 예약 완료.', '서울 강남구 청담동 56', '2026-11-28 18:30:00', 2, TRUE);

-- 10. meet_participant (밥친구 모임 참여자)
--     주최자도 정원에 포함되므로 참여자로 함께 넣는다.
--     2번 모임은 정원 2명이 다 찬 상태(모집중이지만 자리 없음)를 보여주기 위한 예시다.
INSERT INTO `meet_participant` (meet_id, user_id) VALUES
(1, 4),
(1, 3),
(2, 2),
(2, 1);
