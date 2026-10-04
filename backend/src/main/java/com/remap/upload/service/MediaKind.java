package com.remap.upload.service;

import java.util.Arrays;
import java.util.Optional;

/**
 * 업로드를 허용하는 파일 종류.
 *
 * <p>파일 이름(확장자)이나 브라우저가 보낸 Content-Type 은 쉽게 속일 수 있어서, 파일 앞부분의 시그니처(매직 바이트)로 실제 종류를
 * 판별한다. 저장할 때 확장자도 여기서 정한 값으로 붙인다.
 *
 * <p>SVG 는 안에 스크립트를 넣을 수 있어 허용하지 않는다.
 */
public enum MediaKind {
    JPEG(Category.IMAGE, "jpg"),
    PNG(Category.IMAGE, "png"),
    GIF(Category.IMAGE, "gif"),
    WEBP(Category.IMAGE, "webp"),
    MP4(Category.VIDEO, "mp4"),
    MOV(Category.VIDEO, "mov"),
    WEBM(Category.VIDEO, "webm");

    public enum Category {
        IMAGE,
        VIDEO
    }

    private final Category category;
    private final String extension;

    MediaKind(Category category, String extension) {
        this.category = category;
        this.extension = extension;
    }

    public Category category() {
        return category;
    }

    public String extension() {
        return extension;
    }

    /** 확장자로 종류를 찾는다. 저장된 파일 주소를 검사할 때 쓴다. */
    public static Optional<MediaKind> fromExtension(String ext) {
        return Arrays.stream(values()).filter(k -> k.extension.equalsIgnoreCase(ext)).findFirst();
    }

    /**
     * 파일 앞부분(최소 16바이트)으로 종류를 판별한다. 허용하지 않는 종류면 비어 있는 값을 돌려준다.
     *
     * <ul>
     *   <li>JPEG: FF D8 FF
     *   <li>PNG: 89 50 4E 47 0D 0A 1A 0A
     *   <li>GIF: "GIF87a" / "GIF89a"
     *   <li>WEBP: "RIFF" ???? "WEBP"
     *   <li>MP4/MOV: 4번째 바이트부터 "ftyp", 이어지는 브랜드가 "qt  " 면 MOV
     *   <li>WEBM: 1A 45 DF A3 (Matroska/EBML)
     * </ul>
     */
    public static Optional<MediaKind> detect(byte[] head) {
        if (head.length >= 3 && u(head[0]) == 0xFF && u(head[1]) == 0xD8 && u(head[2]) == 0xFF) {
            return Optional.of(JPEG);
        }
        if (startsWith(head, new int[] {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A})) {
            return Optional.of(PNG);
        }
        if (ascii(head, 0, "GIF87a") || ascii(head, 0, "GIF89a")) {
            return Optional.of(GIF);
        }
        if (ascii(head, 0, "RIFF") && ascii(head, 8, "WEBP")) {
            return Optional.of(WEBP);
        }
        if (ascii(head, 4, "ftyp")) {
            return Optional.of(ascii(head, 8, "qt  ") ? MOV : MP4);
        }
        if (startsWith(head, new int[] {0x1A, 0x45, 0xDF, 0xA3})) {
            return Optional.of(WEBM);
        }
        return Optional.empty();
    }

    private static int u(byte b) {
        return b & 0xFF;
    }

    private static boolean startsWith(byte[] head, int[] signature) {
        if (head.length < signature.length) {
            return false;
        }
        for (int i = 0; i < signature.length; i++) {
            if (u(head[i]) != signature[i]) {
                return false;
            }
        }
        return true;
    }

    private static boolean ascii(byte[] head, int offset, String text) {
        if (head.length < offset + text.length()) {
            return false;
        }
        for (int i = 0; i < text.length(); i++) {
            if (head[offset + i] != (byte) text.charAt(i)) {
                return false;
            }
        }
        return true;
    }
}
