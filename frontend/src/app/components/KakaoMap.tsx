import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';

/**
 * 카카오 지도.
 *
 * 맛집 목록을 받아 마커를 찍고, 마커를 누르면 상호명을 보여준다.
 *
 * API 키는 .env 파일의 VITE_KAKAO_MAP_KEY 에서 읽는다.
 * 키가 없으면 지도를 그리지 않고 설정 안내를 대신 보여준다.
 */

export interface MapPlace {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
}

export interface LatLng {
  lat: number;
  lng: number;
}

// tsconfig 가 없는 프로젝트라 import.meta.env 타입이 없어 안전하게 접근한다.
const KAKAO_APP_KEY: string = (import.meta as any).env?.VITE_KAKAO_MAP_KEY ?? '';

/** 서울 시청. 표시할 맛집이 없을 때 지도 중심으로 쓴다. */
const DEFAULT_CENTER = { lat: 37.5665, lng: 126.978 };

const SCRIPT_ID = 'kakao-maps-sdk';

/** SDK 스크립트를 한 번만 불러온다. 여러 화면에서 써도 중복 로드되지 않는다. */
function loadKakaoSdk(): Promise<void> {
  return new Promise((resolve, reject) => {
    const kakao = (window as any).kakao;

    if (kakao?.maps?.LatLng) {
      resolve();
      return;
    }

    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;

    const whenLoaded = () => {
      (window as any).kakao.maps.load(() => resolve());
    };

    if (existing) {
      existing.addEventListener('load', whenLoaded);
      existing.addEventListener('error', () => reject(new Error('SDK 로드 실패')));
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_APP_KEY}&autoload=false`;
    script.addEventListener('load', whenLoaded);
    script.addEventListener('error', () => reject(new Error('SDK 로드 실패')));
    document.head.appendChild(script);
  });
}

export function KakaoMap({
  places,
  height = '360px',
  onPlaceClick,
  className,
  center,
  myLocation,
  onUserMove,
}: {
  places: MapPlace[];
  height?: string;
  onPlaceClick?: (placeId: number) => void;
  /** 기본 테두리/둥근 모서리 대신 다른 스타일을 쓰고 싶을 때 넘긴다. */
  className?: string;
  /** 검색 기준 위치. 맛집이 없으면 이곳을 중심으로, 있으면 이곳과 맛집이 모두 보이게 맞춘다. */
  center?: LatLng | null;
  /** 내 현재 위치. 파란 점으로 표시한다. */
  myLocation?: LatLng | null;
  /** 사용자가 지도를 끌어서 옮겼을 때 새 중심 좌표를 알려준다. (코드로 옮긴 경우는 알리지 않는다) */
  onUserMove?: (center: LatLng) => void;
}) {
  const boxClass =
    className ??
    'rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 transition-colors';
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const myLocationOverlayRef = useRef<any>(null);
  // 지도 생성 시 한 번 등록한 이벤트에서 항상 최신 콜백을 부르기 위해 ref 에 담아 둔다.
  const onUserMoveRef = useRef(onUserMove);
  onUserMoveRef.current = onUserMove;

  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState('');

  // SDK 로드
  useEffect(() => {
    if (!KAKAO_APP_KEY) return;

    let cancelled = false;

    loadKakaoSdk()
      .then(() => {
        if (!cancelled) setSdkReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setSdkError('지도를 불러오지 못했습니다. API 키와 도메인 설정을 확인해주세요.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 지도 생성과 마커 갱신
  useEffect(() => {
    if (!sdkReady || !containerRef.current) return;

    const kakao = (window as any).kakao;

    if (!mapRef.current) {
      mapRef.current = new kakao.maps.Map(containerRef.current, {
        center: new kakao.maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng),
        level: 7,
      });

      // dragend 는 사용자가 직접 끌었을 때만 발생한다. setBounds 같은 코드 이동과 구분하려고 이 이벤트를 쓴다.
      kakao.maps.event.addListener(mapRef.current, 'dragend', () => {
        const c = mapRef.current.getCenter();
        onUserMoveRef.current?.({ lat: c.getLat(), lng: c.getLng() });
      });
    }

    const map = mapRef.current;

    // 이전 마커 정리
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    const base = center ?? DEFAULT_CENTER;

    if (places.length === 0) {
      map.setCenter(new kakao.maps.LatLng(base.lat, base.lng));
      return;
    }

    const bounds = new kakao.maps.LatLngBounds();

    // 기준 위치가 있으면 기준 위치도 화면 안에 들어오게 한다.
    if (center) {
      bounds.extend(new kakao.maps.LatLng(center.lat, center.lng));
    }

    places.forEach((place) => {
      const position = new kakao.maps.LatLng(place.latitude, place.longitude);
      const marker = new kakao.maps.Marker({ map, position, title: place.name });

      const infoWindow = new kakao.maps.InfoWindow({
        content: `<div style="padding:6px 10px;font-size:13px;white-space:nowrap;">${place.name}</div>`,
      });

      kakao.maps.event.addListener(marker, 'mouseover', () => infoWindow.open(map, marker));
      kakao.maps.event.addListener(marker, 'mouseout', () => infoWindow.close());
      kakao.maps.event.addListener(marker, 'click', () => onPlaceClick?.(place.id));

      markersRef.current.push(marker);
      bounds.extend(position);
    });

    // 담긴 맛집이 모두 보이도록 범위를 맞춘다.
    map.setBounds(bounds);
  }, [sdkReady, places, onPlaceClick, center]);

  // 내 위치 표시 (파란 점)
  useEffect(() => {
    if (!sdkReady || !mapRef.current) return;

    const kakao = (window as any).kakao;

    myLocationOverlayRef.current?.setMap(null);
    myLocationOverlayRef.current = null;

    if (!myLocation) return;

    myLocationOverlayRef.current = new kakao.maps.CustomOverlay({
      map: mapRef.current,
      position: new kakao.maps.LatLng(myLocation.lat, myLocation.lng),
      content:
        '<div title="내 위치" style="width:16px;height:16px;border-radius:50%;background:#3b82f6;border:3px solid #fff;box-shadow:0 0 0 6px rgba(59,130,246,.25)"></div>',
      zIndex: 3,
    });
  }, [sdkReady, myLocation]);

  if (!KAKAO_APP_KEY) {
    return (
      <div
        style={{ height }}
        className={`${boxClass} border-dashed bg-gray-50 dark:bg-gray-900/50 flex flex-col items-center justify-center text-center px-6`}
      >
        <MapPin className="w-8 h-8 text-gray-300 mb-3" />
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          카카오 지도 API 키가 설정되지 않았습니다
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
          frontend 폴더에 <code className="font-mono">.env</code> 파일을 만들고
          <br />
          <code className="font-mono">VITE_KAKAO_MAP_KEY=발급받은_JavaScript_키</code> 를 넣은 뒤
          <br />
          개발 서버를 다시 시작해주세요.
        </p>
      </div>
    );
  }

  if (sdkError) {
    return (
      <div
        style={{ height }}
        className={`${boxClass} bg-rose-50 dark:bg-rose-900/30 flex items-center justify-center px-6 text-center`}
      >
        <p className="text-sm text-rose-700 dark:text-rose-300">{sdkError}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className={boxClass}
    />
  );
}
