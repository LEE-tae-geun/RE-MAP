-- =====================================================================
-- RE:MAP 게시글 검색용 FULLTEXT 인덱스 추가
--
-- 게시글 검색(제목/내용)은 LIKE '%검색어%' 라 인덱스를 못 타고 글 전체 본문을 읽었다.
-- ngram 파서(두 글자 단위)로 FULLTEXT 인덱스를 만들어 검색 후보를 먼저 좁힌다.
-- 앱은 후보에 원래 LIKE 를 다시 걸기 때문에 검색 결과는 바뀌지 않는다. (BoardRepository 참고)
--
-- 이미 운영 중인 remap DB 에 1회만 실행한다. (두 번 실행하면 "Duplicate key name" 오류)
-- schema.sql 로 처음부터 만드는 경우에는 이미 포함되어 있어 실행하지 않는다.
-- 인덱스를 만드는 동안 board 쓰기가 잠깐 막힐 수 있다. (글 1만 개 기준 수 초)
--
-- 실행:
--   mysql -u root -p remap < backend/src/main/resources/db/07_board_fulltext.sql
-- =====================================================================

SET NAMES utf8mb4;

-- MySQL 기본 불용어(is, the, to ...)를 켠 채 만들면 그 단어를 검색했을 때 0건이 나온다.
-- 불용어 설정은 인덱스를 만드는 순간의 세션 값을 따른다.
SET SESSION innodb_ft_enable_stopword = 0;

ALTER TABLE board
    ADD FULLTEXT INDEX ft_board_title_content (title, content) WITH PARSER ngram;
