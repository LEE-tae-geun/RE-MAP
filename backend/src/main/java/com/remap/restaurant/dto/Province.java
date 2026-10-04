package com.remap.restaurant.dto;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * 시/도. 맛집 지역 필터의 첫 단계다.
 *
 * <p>주소의 시/도 표기는 데이터마다 다르다. 카카오맵은 "충남 천안시 ...", "강원특별자치도 춘천시 ..." 처럼 쓰고, 직접 입력한 주소는
 * "충청남도 ..." 로 쓰기도 한다. 그래서 시/도마다 가능한 표기를 모두 들고 있다가 그중 하나로 주소가 시작하면 그 시/도로 본다.
 *
 * <p>key 는 화면과 API 가 주고받는 짧은 이름이다. (예: province=충남)
 */
public enum Province {
    SEOUL("서울", "서울", "서울특별시", "서울시"),
    BUSAN("부산", "부산", "부산광역시", "부산시"),
    DAEGU("대구", "대구", "대구광역시", "대구시"),
    INCHEON("인천", "인천", "인천광역시", "인천시"),
    GWANGJU("광주", "광주", "광주광역시", "광주시"),
    DAEJEON("대전", "대전", "대전광역시", "대전시"),
    ULSAN("울산", "울산", "울산광역시", "울산시"),
    SEJONG("세종", "세종특별자치시", "세종", "세종시"),
    GYEONGGI("경기", "경기", "경기도"),
    GANGWON("강원", "강원특별자치도", "강원", "강원도"),
    CHUNGBUK("충북", "충북", "충청북도"),
    CHUNGNAM("충남", "충남", "충청남도"),
    JEONBUK("전북", "전북특별자치도", "전북", "전라북도"),
    JEONNAM("전남", "전남", "전라남도"),
    GYEONGBUK("경북", "경북", "경상북도"),
    GYEONGNAM("경남", "경남", "경상남도"),
    JEJU("제주", "제주특별자치도", "제주", "제주도");

    private final String key;
    private final List<String> addressPrefixes;

    Province(String key, String... addressPrefixes) {
        this.key = key;
        this.addressPrefixes = List.of(addressPrefixes);
    }

    public String key() {
        return key;
    }

    /** 주소가 이 중 하나 + 공백으로 시작하면 이 시/도다. ("경기 광주시" 가 광주광역시로 잡히지 않도록 앞부분만 본다) */
    public List<String> addressPrefixes() {
        return addressPrefixes;
    }

    public static Optional<Province> fromKey(String key) {
        if (key == null) {
            return Optional.empty();
        }
        String trimmed = key.trim();
        return Arrays.stream(values()).filter(p -> p.key.equals(trimmed)).findFirst();
    }
}
