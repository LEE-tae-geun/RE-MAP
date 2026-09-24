-- =====================================================================
-- RE:MAP 데이터베이스 생성 스크립트
-- 대상: MySQL 8.0+
-- 사용법: MySQL 서버에 접속한 뒤(DBA/root 권한) 최초 1회 수동으로 실행한다.
--         (schema.sql / data.sql 은 Spring Boot 애플리케이션이 이미 연결된
--          데이터베이스 위에서 실행되므로 이 파일과 역할을 분리했다.)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS remap
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

-- 애플리케이션 전용 계정이 필요한 경우 아래 예시를 참고하여 생성한다.
-- (비밀번호는 실제 배포 전 반드시 변경할 것)
-- CREATE USER IF NOT EXISTS 'remap_app'@'%' IDENTIFIED BY 'change_this_password';
-- GRANT ALL PRIVILEGES ON remap.* TO 'remap_app'@'%';
-- FLUSH PRIVILEGES;

USE remap;
