package com.remap.restaurant.kakao;

/**
 * 카카오 로컬 API 키워드 검색 결과의 장소 하나.
 *
 * <p>필드 이름은 카카오 응답(documents[])을 그대로 따른다. 좌표는 x 가 경도, y 가 위도다.
 * https://developers.kakao.com/docs/latest/ko/local/dev-guide#search-by-keyword
 */
public record KakaoPlace(
        String id,
        String placeName,
        String categoryName,
        String categoryGroupCode,
        String phone,
        String addressName,
        String roadAddressName,
        String x,
        String y,
        String placeUrl) {

    /** 음식점(FD6) 또는 카페(CE7) 인지. 그 외 장소(편의점, 병원 등)는 맛집으로 등록할 수 없다. */
    public boolean isRestaurant() {
        return "FD6".equals(categoryGroupCode) || "CE7".equals(categoryGroupCode);
    }

    /** 도로명 주소를 우선 쓰고, 없으면 지번 주소를 쓴다. */
    public String bestAddress() {
        return roadAddressName != null && !roadAddressName.isBlank() ? roadAddressName : addressName;
    }
}
