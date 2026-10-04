package com.remap.meet.repository;

import com.remap.meet.entity.Meet;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import java.time.LocalDateTime;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

public interface MeetRepository extends JpaRepository<Meet, Long> {

    /** 상세 조회. 주최자 이름을 함께 보여주므로 fetch join 한다. */
    @Query("SELECT m FROM Meet m JOIN FETCH m.host WHERE m.id = :meetId")
    Optional<Meet> findWithHostById(@Param("meetId") Long meetId);

    /**
     * 참여/취소/정원 변경처럼 인원 수를 기준으로 판단하는 작업에서 쓴다.
     *
     * <p>모임 행에 쓰기 락(SELECT ... FOR UPDATE)을 건다. 같은 모임에 대한 요청은 앞선 트랜잭션이 끝날 때까지 기다리므로, 두 사람이
     * 마지막 한 자리에 동시에 들어와도 인원을 센 뒤 저장하는 사이에 끼어들 수 없다.
     *
     * <p>락을 오래 기다리지 않도록 3초 제한을 둔다.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
    @Query("SELECT m FROM Meet m JOIN FETCH m.host WHERE m.id = :meetId")
    Optional<Meet> findByIdForUpdate(@Param("meetId") Long meetId);

    /**
     * 모임 목록.
     *
     * <p>status 가 RECRUITING 이면 주최자가 마감하지 않았고 만날 시간이 남은 모임만, CLOSED 면 그 반대만, ALL 이면 전부
     * 가져온다. 상태 판단을 쿼리에서 하므로 페이지마다 개수가 어긋나지 않는다.
     *
     * <p>지역은 장소(location) 글자로 판단한다. 모임을 만들 때 "충남 천안시 신부동 ..." 처럼 시/도와 시/군/구를 앞에 붙여
     * 저장하므로 맛집 주소와 같은 규칙을 쓴다.
     *
     * <ul>
     *   <li>시/도: 장소가 "충남 " / "충청남도 " 처럼 그 시/도의 표기 중 하나로 시작
     *   <li>시/군/구: 장소 안의 단어와 정확히 같음 ("서구" 가 "강서구" 에 걸리지 않게 앞에 공백을 붙여 찾는다)
     * </ul>
     *
     * @param keyword LIKE 패턴. 검색어가 없으면 null 을 넘긴다.
     * @param provinceA 시/도 표기 패턴. 표기가 3개보다 적으면 같은 값을 반복해서 넘긴다.
     */
    @Query(
            value =
                    "SELECT m FROM Meet m JOIN FETCH m.host"
                            + " WHERE (:keyword IS NULL"
                            + "        OR m.title LIKE :keyword ESCAPE '!'"
                            + "        OR m.location LIKE :keyword ESCAPE '!')"
                            + "   AND (:status = 'ALL'"
                            + "        OR (:status = 'RECRUITING' AND m.isRecruiting = true AND m.meetingAt > :now)"
                            + "        OR (:status = 'CLOSED' AND (m.isRecruiting = false OR m.meetingAt <= :now)))"
                            + "   AND (:hasProvince = false"
                            + "        OR m.location LIKE :provinceA ESCAPE '!'"
                            + "        OR m.location LIKE :provinceB ESCAPE '!'"
                            + "        OR m.location LIKE :provinceC ESCAPE '!')"
                            + "   AND (:hasCity = false"
                            + "        OR m.location LIKE :cityMiddle ESCAPE '!'"
                            + "        OR m.location LIKE :cityEnd ESCAPE '!')"
                            + " ORDER BY m.id DESC",
            countQuery =
                    "SELECT COUNT(m) FROM Meet m"
                            + " WHERE (:keyword IS NULL"
                            + "        OR m.title LIKE :keyword ESCAPE '!'"
                            + "        OR m.location LIKE :keyword ESCAPE '!')"
                            + "   AND (:status = 'ALL'"
                            + "        OR (:status = 'RECRUITING' AND m.isRecruiting = true AND m.meetingAt > :now)"
                            + "        OR (:status = 'CLOSED' AND (m.isRecruiting = false OR m.meetingAt <= :now)))"
                            + "   AND (:hasProvince = false"
                            + "        OR m.location LIKE :provinceA ESCAPE '!'"
                            + "        OR m.location LIKE :provinceB ESCAPE '!'"
                            + "        OR m.location LIKE :provinceC ESCAPE '!')"
                            + "   AND (:hasCity = false"
                            + "        OR m.location LIKE :cityMiddle ESCAPE '!'"
                            + "        OR m.location LIKE :cityEnd ESCAPE '!')")
    Page<Meet> search(
            @Param("status") String status,
            @Param("keyword") String keyword,
            @Param("now") LocalDateTime now,
            @Param("hasProvince") boolean hasProvince,
            @Param("provinceA") String provinceA,
            @Param("provinceB") String provinceB,
            @Param("provinceC") String provinceC,
            @Param("hasCity") boolean hasCity,
            @Param("cityMiddle") String cityMiddle,
            @Param("cityEnd") String cityEnd,
            Pageable pageable);

    /** 내가 주최했거나 참여한 모임. 만날 시간이 늦은 것부터 보여준다. */
    @Query(
            value =
                    "SELECT m FROM Meet m JOIN FETCH m.host"
                            + " WHERE m.id IN (SELECT p.meet.id FROM MeetParticipant p WHERE p.user.id = :userId)"
                            + " ORDER BY m.meetingAt DESC",
            countQuery =
                    "SELECT COUNT(m) FROM Meet m"
                            + " WHERE m.id IN (SELECT p.meet.id FROM MeetParticipant p WHERE p.user.id = :userId)")
    Page<Meet> findJoinedByUserId(@Param("userId") Long userId, Pageable pageable);
}
