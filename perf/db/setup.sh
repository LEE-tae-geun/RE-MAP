#!/usr/bin/env bash
# 성능 측정용 DB(remap_perf)를 처음부터 다시 만든다.
# 실제 개발 DB(remap)는 건드리지 않는다.
#
#   bash perf/db/setup.sh
#
# 필요: mysql 클라이언트, 환경변수 DB_PASSWORD (DB_USERNAME 기본값 root)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DB=remap_perf
USER_NAME="${DB_USERNAME:-root}"
export MYSQL_PWD="${DB_PASSWORD:?DB_PASSWORD 환경변수가 필요합니다}"

mysql_cmd() { mysql -u"$USER_NAME" --default-character-set=utf8mb4 "$@"; }

echo "[1/3] $DB 데이터베이스 재생성"
mysql_cmd -e "DROP DATABASE IF EXISTS $DB; CREATE DATABASE $DB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

echo "[2/3] schema.sql 적용"
mysql_cmd "$DB" < "$ROOT/backend/src/main/resources/schema.sql"

echo "[3/3] 대량 데이터 삽입 (1~2분 걸릴 수 있음)"
time mysql_cmd "$DB" < "$ROOT/perf/db/seed.sql" > /dev/null

mysql_cmd -N "$DB" -e "
SELECT 'user', COUNT(*) FROM \`user\` UNION ALL
SELECT 'restaurant', COUNT(*) FROM restaurant UNION ALL
SELECT 'review', COUNT(*) FROM review UNION ALL
SELECT 'board', COUNT(*) FROM board UNION ALL
SELECT 'comment', COUNT(*) FROM comment UNION ALL
SELECT 'map', COUNT(*) FROM map UNION ALL
SELECT 'map_restaurant', COUNT(*) FROM map_restaurant UNION ALL
SELECT 'follow', COUNT(*) FROM follow UNION ALL
SELECT 'meet', COUNT(*) FROM meet UNION ALL
SELECT 'meet_participant', COUNT(*) FROM meet_participant UNION ALL
SELECT 'notification', COUNT(*) FROM notification;"
