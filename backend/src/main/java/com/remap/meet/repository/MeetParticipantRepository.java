package com.remap.meet.repository;

import com.remap.meet.entity.MeetParticipant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MeetParticipantRepository extends JpaRepository<MeetParticipant, Long> {

    /** 현재 인원. 주최자도 참여자로 저장되어 있으므로 그대로 센다. */
    @Query("SELECT COUNT(p) FROM MeetParticipant p WHERE p.meet.id = :meetId")
    long countByMeetId(@Param("meetId") Long meetId);

    /**
     * 여러 모임의 인원을 한 번에 센다.
     *
     * <p>목록 화면에서 모임마다 따로 세면 N+1 이 되므로 한 번의 쿼리로 묶는다. 결과는 [meetId, count] 형태다.
     */
    @Query(
            "SELECT p.meet.id, COUNT(p) FROM MeetParticipant p"
                    + " WHERE p.meet.id IN :meetIds GROUP BY p.meet.id")
    List<Object[]> countByMeetIds(@Param("meetIds") List<Long> meetIds);

    @Query(
            "SELECT COUNT(p) > 0 FROM MeetParticipant p"
                    + " WHERE p.meet.id = :meetId AND p.user.id = :userId")
    boolean existsByMeetIdAndUserId(@Param("meetId") Long meetId, @Param("userId") Long userId);

    @Query("SELECT p FROM MeetParticipant p WHERE p.meet.id = :meetId AND p.user.id = :userId")
    Optional<MeetParticipant> findByMeetIdAndUserId(
            @Param("meetId") Long meetId, @Param("userId") Long userId);

    /** 참여자 목록. 이름을 함께 보여주므로 회원을 fetch join 한다. 먼저 들어온 순서다. */
    @Query(
            "SELECT p FROM MeetParticipant p JOIN FETCH p.user"
                    + " WHERE p.meet.id = :meetId ORDER BY p.id ASC")
    List<MeetParticipant> findAllWithUserByMeetId(@Param("meetId") Long meetId);

    /** 여러 모임 중 이 사용자가 참여한 모임 id. 목록에서 '참여 중' 표시에 쓴다. */
    @Query(
            "SELECT p.meet.id FROM MeetParticipant p"
                    + " WHERE p.user.id = :userId AND p.meet.id IN :meetIds")
    List<Long> findJoinedMeetIds(
            @Param("userId") Long userId, @Param("meetIds") List<Long> meetIds);

    /** 회원이 참여한 모임 수 (주최한 모임 포함). 마이페이지에서 쓴다. */
    @Query("SELECT COUNT(p) FROM MeetParticipant p WHERE p.user.id = :userId")
    long countByUserId(@Param("userId") Long userId);

    /** 회원의 최근 모임 참여. 모임 제목과 주최자를 보여주므로 모임과 주최자를 fetch join 한다. */
    @Query(
            "SELECT p FROM MeetParticipant p JOIN FETCH p.meet m JOIN FETCH m.host"
                    + " WHERE p.user.id = :userId ORDER BY p.id DESC")
    List<MeetParticipant> findRecentByUserId(@Param("userId") Long userId, Pageable pageable);

    /**
     * 채팅 접근 권한 계산용. 회원이 참여한 모임 중 만날 시간이 since 이후인 것의 [meetId, meetingAt].
     *
     * <p>오래전에 끝난 모임은 채팅을 볼 수 없으므로 처음부터 가져오지 않는다.
     */
    @Query(
            "SELECT p.meet.id, p.meet.meetingAt FROM MeetParticipant p"
                    + " WHERE p.user.id = :userId AND p.meet.meetingAt > :since"
                    + " ORDER BY p.meet.meetingAt DESC")
    List<Object[]> findChatAccessByUserId(
            @Param("userId") Long userId, @Param("since") java.time.LocalDateTime since);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM MeetParticipant p WHERE p.meet.id = :meetId")
    void deleteByMeetId(@Param("meetId") Long meetId);
}
