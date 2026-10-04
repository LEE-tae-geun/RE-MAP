package com.remap.board.content;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 게시글 본문 형식.
 *
 * <p>네이버 블로그처럼 글 사이사이에 사진/동영상을 넣을 수 있게, 본문을 "블록" 목록으로 저장한다. board.content 컬럼(TEXT)에 아래
 * JSON 으로 들어간다. DB 구조는 바뀌지 않는다.
 *
 * <pre>
 * {"format":"blocks","blocks":[
 *   {"type":"text","text":"오늘 다녀온 곳..."},
 *   {"type":"image","url":"/uploads/2026/10/....jpg","caption":"대표 메뉴"},
 *   {"type":"video","url":"/uploads/2026/10/....mp4"},
 *   {"type":"youtube","video_id":"dQw4w9WgXcQ"}
 * ]}
 * </pre>
 *
 * <p>HTML 을 저장하지 않는 이유: 사용자가 쓴 HTML 을 그대로 화면에 넣으면 스크립트를 심는 공격(XSS)이 가능하다. 블록은 화면(React)이
 * 종류별로 정해진 모양으로만 그리므로 안전하다.
 *
 * <p>이 형식이 생기기 전의 글은 content 가 그냥 텍스트다. parse 는 그런 글을 텍스트 블록 하나로 돌려준다.
 */
public final class BoardContent {

    public static final String TEXT = "text";
    public static final String IMAGE = "image";
    public static final String VIDEO = "video";
    public static final String YOUTUBE = "youtube";

    private static final String FORMAT = "blocks";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private BoardContent() {}

    /** 본문 블록 하나. 종류에 따라 쓰는 필드가 다르다. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Block(
            String type,
            String text,
            String url,
            @JsonProperty("video_id") String videoId,
            String caption) {

        public static Block text(String text) {
            return new Block(TEXT, text, null, null, null);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private record Stored(String format, List<Block> blocks) {}

    public static String toJson(List<Block> blocks) {
        try {
            return MAPPER.writeValueAsString(new Stored(FORMAT, blocks));
        } catch (Exception e) {
            throw new IllegalStateException("본문을 저장 형식으로 바꾸지 못했습니다.", e);
        }
    }

    /** 저장된 본문을 블록 목록으로 읽는다. 예전 텍스트 글은 텍스트 블록 하나가 된다. */
    public static List<Block> parse(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        if (raw.startsWith("{\"format\":\"" + FORMAT + "\"")) {
            try {
                Stored stored = MAPPER.readValue(raw, Stored.class);
                return stored.blocks() == null ? List.of() : stored.blocks();
            } catch (Exception e) {
                // 형식이 깨졌으면 글이 사라지지 않도록 원문을 텍스트로 보여준다.
                return List.of(Block.text(raw));
            }
        }
        return List.of(Block.text(raw));
    }

    /** 글자만 이어 붙인 본문. 목록 미리보기, 마이페이지 최근 활동에 쓴다. */
    public static String plainText(String raw) {
        return parse(raw).stream()
                .filter(b -> TEXT.equals(b.type()) && b.text() != null)
                .map(Block::text)
                .collect(Collectors.joining("\n"))
                .trim();
    }

    /** 첫 번째 사진 주소. 목록 카드의 썸네일로 쓴다. 없으면 null */
    public static String firstImageUrl(String raw) {
        return parse(raw).stream()
                .filter(b -> IMAGE.equals(b.type()))
                .map(Block::url)
                .findFirst()
                .orElse(null);
    }

    /** 동영상(올린 파일 또는 유튜브)이 들어 있는지. 목록 카드 표시용 */
    public static boolean hasVideo(String raw) {
        return parse(raw).stream().anyMatch(b -> VIDEO.equals(b.type()) || YOUTUBE.equals(b.type()));
    }
}
