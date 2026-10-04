package com.remap.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;

/**
 * 회원 엔티티. schema.sql 의 `user` 테이블과 1:1로 대응한다.
 *
 * <p>주의: user 는 MySQL 예약어이므로 테이블명을 백틱으로 감싼다.
 */
@Entity
@Table(name = "`user`")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "email", nullable = false, length = 255, unique = true)
    private String email;

    /** BCrypt 로 암호화된 비밀번호. 평문을 저장하지 않는다. */
    @Column(name = "password", nullable = false, length = 255)
    private String password;

    /** 본명 */
    @Column(name = "user_name", nullable = false, length = 50)
    private String userName;

    @Column(name = "profile_image", length = 500)
    private String profileImage;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected User() {
    }

    private User(String email, String encodedPassword, String userName) {
        this.email = email;
        this.password = encodedPassword;
        this.userName = userName;
    }

    /**
     * 회원을 생성한다.
     *
     * @param encodedPassword 반드시 암호화가 끝난 비밀번호를 넘겨야 한다.
     */
    public static User create(String email, String encodedPassword, String userName) {
        return new User(email, encodedPassword, userName);
    }

    /** 이름과 프로필 사진을 바꾼다. 사진 주소 검사는 서비스 계층에서 끝낸 뒤 호출한다. null 이면 사진을 지운다. */
    public void updateProfile(String userName, String profileImage) {
        this.userName = userName;
        this.profileImage = profileImage;
    }

    /**
     * 비밀번호를 바꾼다.
     *
     * @param encodedPassword 반드시 암호화가 끝난 비밀번호를 넘겨야 한다.
     */
    public void changePassword(String encodedPassword) {
        this.password = encodedPassword;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPassword() {
        return password;
    }

    public String getUserName() {
        return userName;
    }

    public String getProfileImage() {
        return profileImage;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
