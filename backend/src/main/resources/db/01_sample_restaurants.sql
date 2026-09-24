-- =====================================================================
-- RE:MAP 맛집 샘플 데이터 + 개인 지도(내 맛집) 샘플 데이터
--
-- data.sql 과 달리 기존 데이터를 지우지 않고 없는 것만 추가하므로,
-- 여러 번 실행해도 중복이 생기지 않는다.
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/01_sample_restaurants.sql
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. 맛집 추가
--    상호명 + 주소가 이미 있으면 건너뛴다. (맛집 등록 API 의 중복 판정 기준과 동일)
--    좌표는 실제 지역 위치에 가깝게 잡았다.
-- ---------------------------------------------------------------------
INSERT INTO restaurant (name, category, address, latitude, longitude)
SELECT src.n, src.c, src.a, src.la, src.lo
FROM (
              SELECT '광장시장 빈대떡'   AS n, '한식'   AS c, '서울 종로구 창경궁로 88'   AS a, 37.5701000 AS la, 126.9996000 AS lo
    UNION ALL SELECT '명동교자 칼국수',        '한식',        '서울 중구 명동10길 29',        37.5633000,      126.9855000
    UNION ALL SELECT '종로 곱창골목',          '한식',        '서울 종로구 종로 210',         37.5720000,      126.9910000
    UNION ALL SELECT '여의도 초밥집',          '일식',        '서울 영등포구 여의대로 108',   37.5216000,      126.9244000
    UNION ALL SELECT '연남동 우동가게',        '일식',        '서울 마포구 성미산로 161',     37.5625000,      126.9255000
    UNION ALL SELECT '압구정 파스타',          '양식',        '서울 강남구 압구정로 314',     37.5271000,      127.0286000
    UNION ALL SELECT '이태원 스테이크하우스',  '양식',        '서울 용산구 이태원로 200',     37.5345000,      126.9955000
    UNION ALL SELECT '성수동 대림창고 카페',   '카페',        '서울 성동구 성수이로 78',      37.5445000,      127.0557000
    UNION ALL SELECT '연남동 브런치하우스',    '카페',        '서울 마포구 연남로 25',        37.5602000,      126.9250000
    UNION ALL SELECT '신사동 쌀국수',          '아시안',      '서울 강남구 도산대로 130',     37.5163000,      127.0203000
    UNION ALL SELECT '잠실 마라탕',            '아시안',      '서울 송파구 올림픽로 240',     37.5133000,      127.1000000
    UNION ALL SELECT '북촌 한옥 찻집',         '디저트',      '서울 종로구 북촌로 24',        37.5826000,      126.9830000
    UNION ALL SELECT '건대 디저트 카페',       '디저트',      '서울 광진구 능동로 120',       37.5405000,      127.0700000
    UNION ALL SELECT '을지로 노가리 골목',     '기타',        '서울 중구 을지로13길 12',      37.5662000,      126.9915000
) AS src
WHERE NOT EXISTS (
    SELECT 1 FROM restaurant r WHERE r.name = src.n AND r.address = src.a
);

-- ---------------------------------------------------------------------
-- 2. 실제 가입한 회원에게 '내 맛집' 지도를 하나씩 만들어 준다.
--    비밀번호 길이가 60인 계정이 BCrypt 로 저장된 실제 가입 회원이다.
--    (data.sql 의 샘플 계정은 더미 해시라 로그인할 수 없다)
--    이미 지도가 있는 회원은 건너뛴다.
-- ---------------------------------------------------------------------
INSERT INTO map (user_id, title, is_public)
SELECT u.id, '내 맛집', TRUE
FROM `user` u
WHERE LENGTH(u.password) = 60
  AND NOT EXISTS (SELECT 1 FROM map m WHERE m.user_id = u.id);

-- ---------------------------------------------------------------------
-- 3. 각 회원의 '내 맛집' 지도에 맛집을 담아 준다.
--    맛집 id 가 작은 순서로 8곳씩 넣는다.
-- ---------------------------------------------------------------------
INSERT INTO map_restaurant (restaurant_id, map_id, user_id)
SELECT r.id, m.id, m.user_id
FROM map m
JOIN `user` u ON u.id = m.user_id AND LENGTH(u.password) = 60
JOIN (SELECT id FROM restaurant ORDER BY id LIMIT 8) r
WHERE m.title = '내 맛집'
  AND NOT EXISTS (
      SELECT 1 FROM map_restaurant mr
      WHERE mr.restaurant_id = r.id AND mr.map_id = m.id AND mr.user_id = m.user_id
  );
