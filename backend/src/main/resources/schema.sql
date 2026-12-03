-- =====================================================================
-- RE:MAP schema.sql
-- 대상: MySQL 8.0.16+ (CHECK 제약조건 실제 적용을 위해 8.0.16 이상 필요)
-- 문자셋: utf8mb4 / utf8mb4_unicode_ci, 엔진: InnoDB (FK 지원)
--
-- prompt/DB_prompt.md 에 추가된 ERD 초안을 기준으로 재작성함.
-- ERD 원안과 달라진 부분은 파일 하단 주석과 대화 응답의 "주의사항" 참고.
--   1) comment.user_id, map_restaurant.user_id 는 ERD상 board.user_id /
--      map.user_id 를 참조하도록 그려져 있었으나, 기능이 성립하지 않고
--      MySQL에서 FK 생성도 불가능해 user.id 를 직접 참조하도록 수정함.
--   2) 각 테이블 자체 고유번호(Key 등)는 ERD상 string 이었으나 Spring
--      Boot/JPA 표준에 맞춰 BIGINT UNSIGNED AUTO_INCREMENT 로 통일함.
--
-- 테이블 목록: user, restaurant, board, comment, map, map_restaurant,
--             follow, review, meet, meet_participant, notification,
--             notification_setting
-- 생성 순서: 부모 -> 자식 (FK 의존성 순서)
-- 실행 전 remap 데이터베이스가 존재하고 현재 세션이 그 DB를 사용 중이어야
-- 한다. (db/00_create_database.sql 참고)
--
-- 이 파일은 UTF-8 로 저장되어 있다. 한국어 Windows 의 mysql 클라이언트는
-- 기본 문자셋이 cp949 라서 그대로 실행하면 주석(COMMENT)의 한글이 깨지므로,
-- 아래 SET NAMES 로 연결 문자셋을 맞춘다.
-- =====================================================================

SET NAMES utf8mb4;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `notification_setting`;
DROP TABLE IF EXISTS `notification`;
DROP TABLE IF EXISTS `meet_participant`;
DROP TABLE IF EXISTS `meet`;
DROP TABLE IF EXISTS `review`;
DROP TABLE IF EXISTS `follow`;
DROP TABLE IF EXISTS `map_restaurant`;
DROP TABLE IF EXISTS `map`;
DROP TABLE IF EXISTS `comment`;
DROP TABLE IF EXISTS `board`;
DROP TABLE IF EXISTS `restaurant`;
DROP TABLE IF EXISTS `user`;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. user (회원)
--    주의: USER 는 MySQL 예약어이므로 항상 백틱으로 감싼다.
--    ERD의 `eamil`(오타) -> email 로 표기만 수정, `user_name` 은 그대로 유지.
-- ---------------------------------------------------------------------
CREATE TABLE `user` (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '사용자 고유번호',
    email           VARCHAR(255)  NOT NULL COMMENT '이메일',
    password        VARCHAR(255)  NOT NULL COMMENT '비밀번호 (암호화)',
    user_name       VARCHAR(50)   NOT NULL COMMENT '본명',
    profile_image   VARCHAR(500)  NULL     COMMENT '프로필 이미지 경로/URL',
    created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '가입(생성) 시간',
    CONSTRAINT uq_user_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='회원';

-- ---------------------------------------------------------------------
-- 2. restaurant (맛집)
-- ---------------------------------------------------------------------
CREATE TABLE `restaurant` (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '맛집 고유번호',
    -- 카카오맵 장소 id. 사용자 등록은 카카오맵에서 실제로 확인된 장소만 받으므로 항상 채워진다.
    -- 샘플 데이터는 NULL 이다. (UNIQUE 는 NULL 여러 개를 허용한다)
    kakao_place_id  VARCHAR(20)    NULL     COMMENT '카카오 장소 id',
    name            VARCHAR(100)   NOT NULL COMMENT '상호명',
    category        VARCHAR(50)    NOT NULL COMMENT '카테고리',
    kakao_category  VARCHAR(100)   NULL     COMMENT '카카오 원본 분류 (예: 음식점 > 한식 > 삼계탕)',
    address         VARCHAR(255)   NOT NULL COMMENT '식당 주소',
    latitude        DECIMAL(10,7)  NOT NULL COMMENT '위도',
    longitude       DECIMAL(10,7)  NOT NULL COMMENT '경도',
    -- 아래는 상세보기 화면을 위해 추가한 항목이다. (ERD 원안에는 없었다)
    description     TEXT           NULL     COMMENT '가게 소개',
    phone           VARCHAR(20)    NULL     COMMENT '전화번호',
    open_hours      VARCHAR(255)   NULL     COMMENT '영업시간',
    price_range     VARCHAR(20)    NULL     COMMENT '가격대 (예: 1만원대)',
    image_url       VARCHAR(500)   NULL     COMMENT '대표 이미지 경로/URL',
    kakao_place_url VARCHAR(255)   NULL     COMMENT '카카오맵 장소 링크',
    -- 리뷰 기능이 생기면 review 테이블에서 계산해 갱신해야 하는 값이다.
    avg_rating      DECIMAL(2,1)   NOT NULL DEFAULT 0.0 COMMENT '평점 평균',
    review_count    INT UNSIGNED   NOT NULL DEFAULT 0   COMMENT '리뷰 개수',
    -- SQL 스크립트로 넣은 행은 SAMPLE, 앱에서 사용자가 등록한 행은 USER 로 앱이 직접 넣는다.
    source          VARCHAR(20)    NOT NULL DEFAULT 'SAMPLE' COMMENT 'SAMPLE / USER / KAKAO_SEED',
    created_by      BIGINT UNSIGNED NULL    COMMENT '등록한 회원 (탈퇴하면 NULL)',
    created_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '추가 시간',
    CONSTRAINT uq_restaurant_kakao_place UNIQUE (kakao_place_id),
    CONSTRAINT fk_restaurant_created_by
        FOREIGN KEY (created_by) REFERENCES `user`(id) ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_restaurant_category (category),
    INDEX idx_restaurant_location (latitude, longitude),
    INDEX idx_restaurant_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='맛집';

-- ---------------------------------------------------------------------
-- 3. board (블로그 게시글)
--    ERD의 PK(Key, user_id) 복합키를 그대로 유지 (id가 AUTO_INCREMENT라
--    기능상 문제는 없으나, 통상적인 설계는 id 단일 PK).
--    ft_board_title_content: 검색용 FULLTEXT 인덱스 (ngram 파서, 두 글자 단위).
--      LIKE '%검색어%' 는 인덱스를 못 타서 글 전체를 읽는다. 검색 후보를 이 인덱스로 좁힌다. (BoardRepository 참고)
--      MySQL 기본 불용어(is, the, to ...)를 켠 채 만들면 그 단어를 검색했을 때 0건이 나온다.
--      불용어 설정은 인덱스를 만드는 순간의 세션 값을 따르므로 바로 위에서 끈다.
--      board 를 재구성하는 ALTER TABLE 을 할 때도 같은 세션에서 먼저 끌 것.
-- ---------------------------------------------------------------------
SET SESSION innodb_ft_enable_stopword = 0;
CREATE TABLE `board` (
    id              BIGINT UNSIGNED AUTO_INCREMENT COMMENT '게시글 고유번호',
    user_id         BIGINT UNSIGNED NOT NULL COMMENT '작성자',
    -- REVIEW(맛집후기) / RECIPE(레시피) / STORY(음식 이야기) / TRAVEL(맛집 여행) / RECOMMEND(추천)
    category        VARCHAR(20)     NOT NULL DEFAULT 'REVIEW' COMMENT '카테고리',
    title           VARCHAR(200)    NOT NULL COMMENT '게시글 제목',
    content         TEXT            NOT NULL COMMENT '내용',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '게시글 등록 시간',
    PRIMARY KEY (id, user_id),
    CONSTRAINT fk_board_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_board_id (id),
    INDEX idx_board_created_at (created_at),
    INDEX idx_board_category (category),
    FULLTEXT INDEX ft_board_title_content (title, content) WITH PARSER ngram
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='블로그 게시글';
SET SESSION innodb_ft_enable_stopword = 1;

-- ---------------------------------------------------------------------
-- 4. comment (게시글 댓글)
--    [ERD 수정] user_id 는 board.user_id 가 아닌 user.id 를 직접 참조
--    하도록 변경. 원안대로면 게시글 작성자만 자기 글에 댓글을 달 수
--    있게 되어 "게시글 댓글" 기능 자체가 성립하지 않는다.
-- ---------------------------------------------------------------------
CREATE TABLE `comment` (
    id              BIGINT UNSIGNED AUTO_INCREMENT COMMENT '댓글 고유번호',
    board_id        BIGINT UNSIGNED NOT NULL COMMENT '게시글 고유번호',
    user_id         BIGINT UNSIGNED NOT NULL COMMENT '작성자',
    content         VARCHAR(1000)   NOT NULL COMMENT '댓글',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '댓글 추가 시간',
    PRIMARY KEY (id, board_id, user_id),
    CONSTRAINT fk_comment_board
        FOREIGN KEY (board_id) REFERENCES `board`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_comment_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    -- (board_id, id): 게시글의 댓글을 작성 순으로 20개씩 자르는 커서 페이징용. (db/08_comment_board_id_index.sql 참고)
    -- board_id 만 있는 인덱스면 MySQL 이 PK 범위(id > ?)와 합치는 index merge 를 골라 그 글의 댓글을 전부 읽고 정렬했다.
    INDEX idx_comment_board_id_id (board_id, id),
    INDEX idx_comment_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='게시글 댓글';

-- ---------------------------------------------------------------------
-- 5. map (나만의 맛집 지도)
--    is_public 으로 공개/비공개 관리. 공개 지도 조회는 누구나 가능하지만
--    수정/삭제는 소유자만 가능해야 하며, 이는 서비스 계층에서 user_id
--    소유권 검증으로 처리해야 한다 (DB 제약으로는 표현 불가).
-- ---------------------------------------------------------------------
CREATE TABLE `map` (
    id              BIGINT UNSIGNED AUTO_INCREMENT COMMENT '리스트(지도) 고유번호',
    user_id         BIGINT UNSIGNED NOT NULL COMMENT '소유자',
    title           VARCHAR(100)    NULL COMMENT '리스트 이름',
    is_public       BOOLEAN         NOT NULL DEFAULT FALSE COMMENT '공개/비공개',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '만든 시간',
    PRIMARY KEY (id, user_id),
    CONSTRAINT fk_map_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_map_id (id),
    INDEX idx_map_is_public (is_public)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='나만의 맛집 지도';

-- ---------------------------------------------------------------------
-- 6. map_restaurant (map : restaurant N:M 중간 테이블)
--    [ERD 수정] user_id 는 map.user_id 가 아닌 user.id 를 직접 참조하도록
--    변경 (사유는 comment.user_id 와 동일). map_id 로 이미 소유자를 알 수
--    있어 사실상 중복 정보지만, ERD에 명시된 컬럼이라 그대로 유지했다.
-- ---------------------------------------------------------------------
CREATE TABLE `map_restaurant` (
    restaurant_id   BIGINT UNSIGNED NOT NULL COMMENT '맛집 고유번호',
    map_id          BIGINT UNSIGNED NOT NULL COMMENT '리스트(지도) 고유번호',
    user_id         BIGINT UNSIGNED NOT NULL COMMENT '저장한 사용자',
    PRIMARY KEY (restaurant_id, map_id, user_id),
    CONSTRAINT fk_maprestaurant_restaurant
        FOREIGN KEY (restaurant_id) REFERENCES `restaurant`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_maprestaurant_map
        FOREIGN KEY (map_id) REFERENCES `map`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_maprestaurant_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_maprestaurant_map_id (map_id),
    INDEX idx_maprestaurant_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='지도-맛집 저장 매핑';

-- ---------------------------------------------------------------------
-- 7. follow (사용자 팔로우)
--    user_id = 팔로우 하는 사람(follower), user_id2 = 팔로우 받는 사람
--    (following) 으로 가정 (ERD 코멘트가 둘 다 '사용자 ID'로만 되어있어
--    순서로 추정한 것이므로 반대라면 알려줄 것).
--    [추가] 중복 팔로우 방지 UNIQUE 제약을 추가했다 (ERD엔 없음).
--    [제약] 자기 자신 팔로우 방지는 CHECK 로 걸 수 없다. MySQL 8 은
--    참조 동작(ON DELETE/UPDATE CASCADE)이 설정된 컬럼에 CHECK 제약을
--    허용하지 않기 때문이다 (ERROR 3823). follower_id = following_id
--    검사는 서비스 계층에서 처리해야 한다.
-- ---------------------------------------------------------------------
CREATE TABLE `follow` (
    id              BIGINT UNSIGNED AUTO_INCREMENT COMMENT '중복 방지용 식별자',
    follower_id     BIGINT UNSIGNED NOT NULL COMMENT '팔로우 하는 사람',
    following_id    BIGINT UNSIGNED NOT NULL COMMENT '팔로우 받는 사람',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '팔로우한 시간',
    PRIMARY KEY (id, follower_id, following_id),
    CONSTRAINT fk_follow_follower
        FOREIGN KEY (follower_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_follow_following
        FOREIGN KEY (following_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT uq_follow_pair UNIQUE (follower_id, following_id),
    INDEX idx_follow_following_id (following_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='팔로우';

-- ---------------------------------------------------------------------
-- 8. review (리뷰)
--    [추가] rating 범위 검증 CHECK(1~5) 를 추가했다 (ERD엔 없음).
--    참고: PK에 id가 포함돼 있어 "한 맛집당 리뷰 1개" 같은 제약은 이
--    PK만으로는 강제되지 않는다. 필요하면 UNIQUE(user_id, restaurant_id)
--    를 별도로 추가해야 한다.
-- ---------------------------------------------------------------------
CREATE TABLE `review` (
    id              BIGINT UNSIGNED AUTO_INCREMENT COMMENT '리뷰 고유번호',
    user_id         BIGINT UNSIGNED  NOT NULL COMMENT '작성자',
    restaurant_id   BIGINT UNSIGNED  NOT NULL COMMENT '맛집 고유번호',
    rating          TINYINT UNSIGNED NOT NULL COMMENT '별점 (1~5)',
    content         TEXT             NULL     COMMENT '리뷰 내용',
    created_at      DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '등록 시간',
    PRIMARY KEY (id, user_id, restaurant_id),
    CONSTRAINT fk_review_user
        FOREIGN KEY (user_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_review_restaurant
        FOREIGN KEY (restaurant_id) REFERENCES `restaurant`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5),
    INDEX idx_review_restaurant_id (restaurant_id),
    INDEX idx_review_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='리뷰';

-- ---------------------------------------------------------------------
-- 9. meet (밥친구 모임)
--    host_id: 주최자 (ERD의 user_id). 모임 장소는 restaurant 연동 없이
--    location 자유 텍스트로만 관리 (ERD에 restaurant 연결 없음).
--    참여자는 10. meet_participant 에 따로 저장한다.
--    is_recruiting 은 주최자가 직접 마감/재개할 때만 바뀐다. 정원이 차도
--    자동으로 마감하지 않으며, meeting_at 이 지나면 앱에서 마감으로 본다.
-- ---------------------------------------------------------------------
CREATE TABLE `meet` (
    id                 BIGINT UNSIGNED AUTO_INCREMENT COMMENT '밥친구 모집 고유번호',
    host_id            BIGINT UNSIGNED   NOT NULL COMMENT '주최자',
    title              VARCHAR(200)      NOT NULL COMMENT '게시글 제목',
    description        TEXT              NOT NULL COMMENT '모집 내용',
    location           VARCHAR(255)      NOT NULL COMMENT '지역',
    meeting_at         DATETIME          NOT NULL COMMENT '만날 시간',
    max_participants   SMALLINT UNSIGNED NOT NULL COMMENT '모집 정원',
    is_recruiting      BOOLEAN           NOT NULL DEFAULT TRUE COMMENT '모집중(TRUE)/마감(FALSE)',
    created_at         DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '게시 시간',
    PRIMARY KEY (id, host_id),
    CONSTRAINT fk_meet_host
        FOREIGN KEY (host_id) REFERENCES `user`(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_meet_id (id),
    INDEX idx_meet_meeting_at (meeting_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='밥친구 모임';

-- ---------------------------------------------------------------------
-- 10. meet_participant (밥친구 모임 참여자)
--    ERD 에 없던 테이블로, 참여/참여 취소/인원 확인을 위해 추가했다.
--    주최자도 모임 생성 시 참여자로 함께 저장하므로 행 수가 곧 현재 인원이다.
--    uq_meet_participant 가 같은 사람의 중복 참여를 DB 차원에서 막는다.
--    정원 초과는 앱에서 meet 행에 비관적 락(SELECT ... FOR UPDATE)을 걸고
--    인원을 센 뒤 저장하는 방식으로 막는다.
-- ---------------------------------------------------------------------
CREATE TABLE `meet_participant` (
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
