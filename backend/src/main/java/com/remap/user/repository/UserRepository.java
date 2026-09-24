package com.remap.user.repository;

import com.remap.user.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    /** 이메일 중복 검사용. */
    boolean existsByEmail(String email);

    /** 로그인 등에서 사용. */
    Optional<User> findByEmail(String email);
}
