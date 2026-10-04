package com.remap.notification.repository;

import com.remap.notification.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** 내 알림. 최근 것부터. (user_id, is_read, id) 인덱스를 탄다. */
    @Query(
            value = "SELECT n FROM Notification n WHERE n.userId = :userId ORDER BY n.id DESC",
            countQuery = "SELECT COUNT(n) FROM Notification n WHERE n.userId = :userId")
    Page<Notification> findByUserId(@Param("userId") Long userId, Pageable pageable);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.userId = :userId AND n.read = false")
    long countUnread(@Param("userId") Long userId);

    /** 내 알림을 모두 읽음으로. 하나씩 고치지 않고 한 번의 UPDATE 로 처리한다. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Notification n SET n.read = true WHERE n.userId = :userId AND n.read = false")
    int markAllRead(@Param("userId") Long userId);
}
