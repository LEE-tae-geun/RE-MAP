-- =====================================================================
-- RE:MAP 맛집 상세 정보 컬럼 추가 + 샘플 값 채우기
--
-- 상세보기 화면에 필요한 항목(소개, 전화번호, 영업시간, 가격대, 대표 이미지,
-- 평점)이 restaurant 테이블에 없어서 추가한다.
--
-- 이미 만들어 둔 DB 를 수정하는 스크립트이며, 새로 만드는 경우에는
-- schema.sql 에 같은 컬럼이 이미 들어 있으므로 1번 단계는 건너뛴다.
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/02_restaurant_detail.sql
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. 컬럼 추가
--    MySQL 은 ADD COLUMN IF NOT EXISTS 를 지원하지 않으므로 한 번만 실행한다.
--    이미 추가한 뒤 다시 실행하면 "Duplicate column name" 오류가 나는데,
--    그 경우 이 단계는 건너뛰고 아래 2번만 실행하면 된다.
-- ---------------------------------------------------------------------
ALTER TABLE restaurant
    ADD COLUMN description  TEXT          NULL COMMENT '가게 소개'                AFTER longitude,
    ADD COLUMN phone        VARCHAR(20)   NULL COMMENT '전화번호'                 AFTER description,
    ADD COLUMN open_hours   VARCHAR(255)  NULL COMMENT '영업시간'                 AFTER phone,
    ADD COLUMN price_range  VARCHAR(20)   NULL COMMENT '가격대 (예: 1만원대)'     AFTER open_hours,
    ADD COLUMN image_url    VARCHAR(500)  NULL COMMENT '대표 이미지 경로/URL'     AFTER price_range,
    ADD COLUMN avg_rating   DECIMAL(2,1)  NOT NULL DEFAULT 0.0 COMMENT '평점 평균 (리뷰 기능 생기면 재계산)' AFTER image_url,
    ADD COLUMN review_count INT UNSIGNED  NOT NULL DEFAULT 0   COMMENT '리뷰 개수 (리뷰 기능 생기면 재계산)' AFTER avg_rating;

-- ---------------------------------------------------------------------
-- 2. 샘플 상세 정보
--    리뷰 기능이 없어서 평점과 리뷰 수도 임의 값이다.
--    아직 값이 비어 있는 행만 채우므로 여러 번 실행해도 덮어쓰지 않는다.
-- ---------------------------------------------------------------------
UPDATE restaurant SET
    description = CASE id
        WHEN 1  THEN '50년 전통 삼계탕 전문점입니다. 매일 아침 국내산 닭과 6년근 인삼으로 육수를 냅니다.'
        WHEN 2  THEN '12시간 고아낸 돈코츠 육수가 자랑입니다. 면 굵기와 익힘 정도를 선택할 수 있습니다.'
        WHEN 3  THEN '예약제로 운영하는 오마카세입니다. 그날 들어온 제철 생선으로 15피스 코스를 냅니다.'
        WHEN 4  THEN '홍대에서 20년 넘게 자리를 지킨 부대찌개집입니다. 사리 추가는 무료입니다.'
        WHEN 5  THEN '멕시코 현지식 소프트 타코를 냅니다. 살사는 매일 직접 만듭니다.'
        WHEN 6  THEN '광장시장 안쪽 노포입니다. 녹두를 직접 갈아 부치는 빈대떡이 대표 메뉴입니다.'
        WHEN 7  THEN '진한 사골 육수에 손칼국수를 말아 냅니다. 만두도 직접 빚습니다.'
        WHEN 8  THEN '숯불에 굽는 소곱창 골목의 터줏대감입니다. 초벌해서 나와 오래 기다리지 않습니다.'
        WHEN 9  THEN '여의도 직장인들이 점심에 줄 서는 초밥집입니다. 런치 세트가 가성비 좋습니다.'
        WHEN 10 THEN '가쓰오부시를 직접 우린 국물에 쫄깃한 사누키 우동을 냅니다.'
        WHEN 11 THEN '생면을 직접 뽑는 이탈리안 레스토랑입니다. 트러플 파스타가 시그니처입니다.'
        WHEN 12 THEN '드라이에이징 한우와 수입육을 함께 다룹니다. 와인 리스트가 넓습니다.'
        WHEN 13 THEN '창고를 개조한 대형 카페입니다. 자리가 넓어 오래 앉아 있기 좋습니다.'
        WHEN 14 THEN '주말 브런치로 유명한 곳입니다. 에그베네딕트와 수제 그래놀라가 인기입니다.'
        WHEN 15 THEN '베트남 현지 방식으로 끓인 쌀국수를 냅니다. 고수는 따로 요청하면 뺄 수 있습니다.'
        WHEN 16 THEN '재료를 직접 골라 담는 마라탕 전문점입니다. 맵기는 5단계로 조절됩니다.'
        WHEN 17 THEN '북촌 한옥을 그대로 쓰는 전통 찻집입니다. 대추차와 약과가 유명합니다.'
        WHEN 18 THEN '매일 굽는 시즌 케이크와 스콘을 냅니다. 건대 근처 디저트 맛집입니다.'
        WHEN 19 THEN '을지로 노가리 골목의 오래된 호프집입니다. 노가리와 생맥주가 기본 조합입니다.'
        ELSE description END,
    phone = CASE id
        WHEN 1 THEN '02-733-1240' WHEN 2  THEN '02-334-5521' WHEN 3  THEN '02-548-7710'
        WHEN 4 THEN '02-322-8845' WHEN 5  THEN '02-797-3388' WHEN 6  THEN '02-2266-0107'
        WHEN 7 THEN '02-776-5348' WHEN 8  THEN '02-765-4512' WHEN 9  THEN '02-783-2211'
        WHEN 10 THEN '02-336-9912' WHEN 11 THEN '02-517-4433' WHEN 12 THEN '02-794-6677'
        WHEN 13 THEN '02-498-7474' WHEN 14 THEN '02-325-1189' WHEN 15 THEN '02-544-2062'
        WHEN 16 THEN '02-412-7733' WHEN 17 THEN '02-744-0331' WHEN 18 THEN '02-462-5580'
        WHEN 19 THEN '02-2273-4592'
        ELSE phone END,
    open_hours = CASE
        WHEN id IN (13, 14, 17, 18) THEN '매일 10:00 - 22:00'
        WHEN id IN (3, 12, 19)      THEN '월-토 17:00 - 24:00 (일요일 휴무)'
        WHEN id IN (6, 8)           THEN '매일 11:00 - 23:00'
        ELSE '매일 11:00 - 21:30 (브레이크타임 15:00 - 17:00)' END,
    price_range = CASE
        WHEN id IN (3, 12)              THEN '5만원 이상'
        WHEN id IN (1, 11)              THEN '2만원대'
        WHEN id IN (9, 13, 14, 17, 18)  THEN '1만원대'
        ELSE '1만원 미만' END,
    image_url = CASE category
        WHEN '한식'   THEN 'https://images.unsplash.com/photo-1770143670427-875bd44fd9c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080'
        WHEN '일식'   THEN 'https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080'
        WHEN '양식'   THEN 'https://images.unsplash.com/photo-1630443876697-e0d2faac7b51?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080'
        WHEN '카페'   THEN 'https://images.unsplash.com/photo-1687748025388-ce0e6e900805?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080'
        WHEN '아시안' THEN 'https://images.unsplash.com/photo-1688845465690-e5ea24774fd5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080'
        WHEN '디저트' THEN 'https://images.unsplash.com/photo-1757961048258-00c5ece18c15?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080'
        ELSE 'https://images.unsplash.com/photo-1551729513-02ac4976572c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080' END,
    avg_rating = CASE id
        WHEN 1 THEN 4.6 WHEN 2  THEN 4.3 WHEN 3  THEN 4.9 WHEN 4  THEN 4.1 WHEN 5  THEN 4.4
        WHEN 6 THEN 4.5 WHEN 7  THEN 4.7 WHEN 8  THEN 4.2 WHEN 9  THEN 4.5 WHEN 10 THEN 4.0
        WHEN 11 THEN 4.6 WHEN 12 THEN 4.8 WHEN 13 THEN 4.3 WHEN 14 THEN 4.4 WHEN 15 THEN 4.2
        WHEN 16 THEN 4.0 WHEN 17 THEN 4.7 WHEN 18 THEN 4.5 WHEN 19 THEN 4.1
        ELSE avg_rating END,
    review_count = CASE id
        WHEN 1 THEN 218 WHEN 2  THEN 96  WHEN 3  THEN 143 WHEN 4  THEN 72  WHEN 5  THEN 88
        WHEN 6 THEN 305 WHEN 7  THEN 412 WHEN 8  THEN 129 WHEN 9  THEN 164 WHEN 10 THEN 57
        WHEN 11 THEN 133 WHEN 12 THEN 91  WHEN 13 THEN 276 WHEN 14 THEN 188 WHEN 15 THEN 104
        WHEN 16 THEN 63  WHEN 17 THEN 152 WHEN 18 THEN 119 WHEN 19 THEN 241
        ELSE review_count END
WHERE description IS NULL;
