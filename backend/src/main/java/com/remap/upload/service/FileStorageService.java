package com.remap.upload.service;

import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.upload.dto.UploadResponse;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * 게시글에 넣을 사진/동영상을 서버 디스크에 저장한다.
 *
 * <p>저장 위치는 upload.dir (환경변수 UPLOAD_DIR, 기본값 ./uploads). 파일 이름은 사용자가 올린 이름을 쓰지 않고 무작위 UUID 로
 * 만든다. 경로 조작(../)이나 같은 이름 덮어쓰기를 막고, 다른 사람 파일 주소를 추측하기도 어렵게 하기 위해서다.
 *
 * <p>저장된 파일은 /uploads/연/월/UUID.확장자 주소로 누구나 볼 수 있다. (WebConfig 에서 제공)
 */
@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    public static final String URL_PREFIX = "/uploads/";

    /** 우리가 저장한 파일 주소 형식. 게시글 블록에 들어오는 주소를 이 형식으로만 받는다. */
    private static final Pattern STORED_URL =
            Pattern.compile("^/uploads/(\\d{4})/(\\d{2})/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\\.([a-z0-9]+)$");

    private final Path root;
    private final long maxImageBytes;
    private final long maxVideoBytes;

    public FileStorageService(
            @Value("${upload.dir:./uploads}") String dir,
            @Value("${upload.max-image-mb:10}") long maxImageMb,
            @Value("${upload.max-video-mb:100}") long maxVideoMb) {
        this.root = Path.of(dir).toAbsolutePath().normalize();
        this.maxImageBytes = maxImageMb * 1024 * 1024;
        this.maxVideoBytes = maxVideoMb * 1024 * 1024;
        log.info("업로드 파일 저장 위치: {}", root);
    }

    public Path rootDirectory() {
        return root;
    }

    public UploadResponse store(MultipartFile file, Long userId) {

        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.UPLOAD_EMPTY);
        }

        MediaKind kind = detectKind(file);

        long limit = kind.category() == MediaKind.Category.IMAGE ? maxImageBytes : maxVideoBytes;
        if (file.getSize() > limit) {
            throw new BusinessException(ErrorCode.UPLOAD_TOO_LARGE);
        }

        LocalDate today = LocalDate.now();
        String relative =
                String.format(
                        "%04d/%02d/%s.%s",
                        today.getYear(), today.getMonthValue(), UUID.randomUUID(), kind.extension());

        Path target = root.resolve(relative).normalize();
        if (!target.startsWith(root)) {
            // 위 형식상 일어날 수 없지만, 저장 위치 밖으로 쓰는 일이 없도록 한 번 더 막는다.
            throw new BusinessException(ErrorCode.UPLOAD_FAILED);
        }

        try (InputStream in = file.getInputStream()) {
            Files.createDirectories(target.getParent());
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            log.warn("파일 저장 실패: {}", e.getMessage());
            throw new BusinessException(ErrorCode.UPLOAD_FAILED);
        }

        log.info("업로드: user={}, kind={}, size={}, path={}", userId, kind, file.getSize(), relative);

        return new UploadResponse(URL_PREFIX + relative, kind.category().name(), file.getSize());
    }

    /**
     * 우리 서버에 실제로 저장된 파일 주소인지, 그리고 원하는 종류(사진/동영상)인지 확인한다.
     *
     * <p>게시글에 외부 주소나 다른 종류의 파일을 끼워 넣지 못하게 할 때 쓴다.
     */
    public boolean isStoredMedia(String url, MediaKind.Category category) {
        if (url == null) {
            return false;
        }
        Matcher m = STORED_URL.matcher(url);
        if (!m.matches()) {
            return false;
        }
        Optional<MediaKind> kind = MediaKind.fromExtension(m.group(4));
        if (kind.isEmpty() || kind.get().category() != category) {
            return false;
        }
        Path file = root.resolve(url.substring(URL_PREFIX.length())).normalize();
        return file.startsWith(root) && Files.isRegularFile(file);
    }

    private MediaKind detectKind(MultipartFile file) {
        byte[] head = new byte[16];
        try (InputStream in = file.getInputStream()) {
            int read = in.readNBytes(head, 0, head.length);
            byte[] actual = read == head.length ? head : java.util.Arrays.copyOf(head, Math.max(read, 0));
            return MediaKind.detect(actual)
                    .orElseThrow(() -> new BusinessException(ErrorCode.UPLOAD_UNSUPPORTED_TYPE));
        } catch (IOException e) {
            throw new BusinessException(ErrorCode.UPLOAD_FAILED);
        }
    }
}
