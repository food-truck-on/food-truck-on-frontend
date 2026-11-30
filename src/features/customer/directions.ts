type Place = {
  name: string;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
};

/**
 * 카카오맵 길찾기 링크. 앱 키 없이 열리고, 카카오맵 앱이 있으면 앱으로 넘어간다.
 * 공유 페이지와 주변 트럭 시트가 같이 쓴다. 좌표나 위치 문구가 없으면 null — 버튼을 그리지 않는다.
 */
export function directionsUrl(place: Place): string | null {
  if (place.latitude === null || place.longitude === null || !place.location_label) {
    return null;
  }
  const label = encodeURIComponent(`${place.name} · ${place.location_label}`);
  return `https://map.kakao.com/link/to/${label},${place.latitude},${place.longitude}`;
}
