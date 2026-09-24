package com.remap.user.service;

import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.global.jwt.JwtTokenProvider;
import com.remap.user.dto.LoginRequest;
import com.remap.user.dto.LoginResponse;
import com.remap.user.dto.SignupRequest;
import com.remap.user.dto.SignupResponse;
import com.remap.user.dto.UserInfoResponse;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    /**
     * 회원가입을 처리한다.
     *
     * <p>순서: 비밀번호 확인 -> 이메일 중복 검사 -> 비밀번호 암호화 -> 저장
     */
    @Transactional
    public SignupResponse signup(SignupRequest request) {

        // 1. 비밀번호 확인
        if (!request.isPasswordMatched()) {
            throw new BusinessException(ErrorCode.PASSWORD_MISMATCH);
        }

        // 2. 이메일 중복 검사
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException(ErrorCode.DUPLICATE_EMAIL);
        }

        // 3. 비밀번호 암호화 (평문 저장 금지)
        String encodedPassword = passwordEncoder.encode(request.password());

        // 4. 저장
        User user = User.create(request.email(), encodedPassword, request.userName());

        try {
            return SignupResponse.from(userRepository.save(user));
        } catch (DataIntegrityViolationException e) {
            // 2번 검사와 저장 사이에 동일한 이메일이 먼저 저장된 경우(동시 요청).
            // DB 의 uq_user_email 제약이 최종 방어선이 된다.
            throw new BusinessException(ErrorCode.DUPLICATE_EMAIL);
        }
    }

    /**
     * 로그인을 처리하고 Access Token 을 발급한다.
     *
     * <p>순서: 이메일로 조회 -> 비밀번호 검증 -> 토큰 발급
     *
     * <p>이메일이 없는 경우와 비밀번호가 틀린 경우 모두 같은 예외를 던진다. 어느 쪽이 틀렸는지 알려주면 가입된 이메일을 추측할 수 있기 때문이다.
     */
    public LoginResponse login(LoginRequest request) {

        User user =
                userRepository
                        .findByEmail(request.email())
                        .orElseThrow(() -> new BusinessException(ErrorCode.LOGIN_FAILED));

        // 평문 비밀번호와 저장된 BCrypt 해시를 비교한다.
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new BusinessException(ErrorCode.LOGIN_FAILED);
        }

        String accessToken = jwtTokenProvider.createAccessToken(user.getId(), user.getUserName());

        return LoginResponse.of(accessToken, user);
    }

    /** 토큰에서 추출한 사용자 고유번호로 본인 정보를 조회한다. */
    public UserInfoResponse getMyInfo(Long userId) {
        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        return UserInfoResponse.from(user);
    }
}
