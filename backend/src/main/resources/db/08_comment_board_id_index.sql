-- =====================================================================
-- RE:MAP 댓글 커서 페이징용 인덱스로 교체
--
-- 게시글 상세는 댓글을 처음 20개만 담고, 나머지는 "이 댓글 id 다음부터 20개" 로 이어 받는다.
--   WHERE board_id = ? AND id > ? ORDER BY id LIMIT 20
-- 기존 idx_comment_board_id(board_id) 로는 MySQL 이 이 인덱스와 PK 범위(id > ?)를 합치는
-- index merge(intersection) 를 골라, 그 글의 남은 댓글을 전부 읽고 정렬한 뒤 20개를 잘랐다.
-- (댓글 498개 글: 3~9ms) (board_id, id) 복합 인덱스면 인덱스 순서대로 20개만 읽고 멈춘다. (약 0.3ms)
--
-- board_id 로 시작하므로 fk_comment_board 외래키와 댓글 수 집계(board_id IN ...)도 이 인덱스를 그대로 쓴다.
--
-- 이미 운영 중인 remap DB 에 1회만 실행한다.
-- schema.sql 로 처음부터 만드는 경우에는 이미 포함되어 있어 실행하지 않는다.
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/08_comment_board_id_index.sql
-- =====================================================================

SET NAMES utf8mb4;

-- 새 인덱스를 먼저 만들고 옛 인덱스를 지운다. (외래키가 쓸 인덱스가 잠시도 없어지지 않게 한 문장으로)
ALTER TABLE comment
    ADD INDEX idx_comment_board_id_id (board_id, id),
    DROP INDEX idx_comment_board_id;
