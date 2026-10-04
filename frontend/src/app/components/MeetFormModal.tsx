import { useState, FormEvent } from 'react';
import { X } from 'lucide-react';
import { ApiError } from '../api/client';
import type { Meet, MeetInput } from '../api/meet';
import { PROVINCES, findProvince, composeLocation, splitLocation } from '../data/regions';

/**
 * 모임 만들기 / 수정 창.
 *
 * initial 을 넘기면 수정, 없으면 새로 만들기다.
 * 실제 저장은 onSubmit 이 하고, 서버 에러 메시지는 이 창 안에 그대로 보여준다.
 */
export function MeetFormModal({
  initial,
  onClose,
  onSubmit,
}: {
  initial?: Meet;
  onClose: () => void;
  onSubmit: (input: MeetInput) => Promise<void>;
}) {
  const isEdit = initial !== undefined;

  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  // 장소는 시/도 + 시/군/구 + 상세 장소로 나눠 받고, 저장할 때 "충남 천안시 신부동 ..." 처럼 합친다.
  // 그래야 밥친구 목록의 지역 필터(시/도, 시/군/구)에 걸린다.
  const initialPlace = splitLocation(initial?.location ?? '');
  const [provinceKey, setProvinceKey] = useState(initialPlace.provinceKey);
  const [city, setCity] = useState(initialPlace.city);
  const [placeDetail, setPlaceDetail] = useState(initialPlace.detail);
  const province = findProvince(provinceKey);
  // datetime-local 입력은 "2026-11-21T12:00" 형식을 쓴다.
  const [meetingAt, setMeetingAt] = useState(initial?.meeting_at.slice(0, 16) ?? '');
  const [maxParticipants, setMaxParticipants] = useState(
    String(initial?.max_participants ?? 4),
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !description.trim() || !placeDetail.trim() || !meetingAt) {
      setError('모든 항목을 입력해주세요.');
      return;
    }
    if (!province) {
      setError('모임 지역(시/도)을 선택해주세요.');
      return;
    }
    if (province.cities.length > 0 && !city) {
      setError('모임 지역(시/군/구)을 선택해주세요.');
      return;
    }

    const max = Number(maxParticipants);
    if (!Number.isInteger(max) || max < 2 || max > 100) {
      setError('모집 정원은 주최자 포함 2~100명으로 입력해주세요.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        location: composeLocation(provinceKey, city, placeDetail),
        meeting_at: meetingAt,
        max_participants: max,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        // 입력값 오류면 항목별 메시지를 이어서 보여준다.
        setError(
          err.fieldErrors.length > 0
            ? err.fieldErrors.map((f) => f.message).join(' ')
            : err.message,
        );
      } else {
        setError('저장하지 못했습니다.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl px-4 py-3 border border-gray-200 dark:border-gray-700 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-900/40 outline-none transition-all';
  const labelClass = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 md:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {isEdit ? '모임 수정' : '모임 만들기'}
          </h2>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>제목</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="예) 종로 삼계탕 같이 드실 분"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>모집 내용</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder="어떤 모임인지 소개해주세요."
              className={`${inputClass} resize-none`}
            />
          </div>

          <div>
            <label className={labelClass}>장소</label>
            <div className="grid grid-cols-2 gap-3 mb-2">
              <select
                value={provinceKey}
                onChange={(e) => {
                  setProvinceKey(e.target.value);
                  setCity('');
                }}
                aria-label="시/도"
                className={inputClass}
              >
                <option value="">시/도 선택</option>
                {PROVINCES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                disabled={!province || province.cities.length === 0}
                aria-label="시/군/구"
                className={`${inputClass} disabled:opacity-50`}
              >
                <option value="">
                  {province && province.cities.length === 0 ? '(시/군/구 없음)' : '시/군/구 선택'}
                </option>
                {province?.cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={placeDetail}
              onChange={(e) => setPlaceDetail(e.target.value)}
              maxLength={200}
              placeholder="상세 장소 (예: 신부동 맛집거리 3번 출구)"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>만날 시간</label>
              <input
                type="datetime-local"
                value={meetingAt}
                onChange={(e) => setMeetingAt(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>정원 (본인 포함)</label>
              <input
                type="number"
                min={2}
                max={100}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            만날 시간이 지나면 모집이 자동으로 끝납니다. 정원이 차도 직접 마감하기 전까지는 모집중으로 표시됩니다.
          </p>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-3 font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all disabled:opacity-60"
            >
              {submitting ? '저장 중...' : isEdit ? '수정하기' : '만들기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
