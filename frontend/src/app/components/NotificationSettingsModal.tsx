import { useState, useEffect } from 'react';
import { X, MessageSquare, MapPin, UserPlus } from 'lucide-react';
import { ApiError } from '../api/client';
import {
  getNotificationSettings,
  updateNotificationSettings,
  NotificationSettings,
} from '../api/notification';

const ITEMS: {
  key: keyof NotificationSettings;
  title: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    key: 'comment_enabled',
    title: '댓글 알림',
    description: '내 블로그 글에 댓글이 달리면 알려드려요.',
    icon: <MessageSquare className="w-5 h-5" />,
  },
  {
    key: 'meet_enabled',
    title: '밥친구 모임 알림',
    description: '내가 만든 모임에 누군가 참여하면 알려드려요.',
    icon: <MapPin className="w-5 h-5" />,
  },
  {
    key: 'follow_enabled',
    title: '팔로우 알림',
    description: '누군가 나를 팔로우하면 알려드려요.',
    icon: <UserPlus className="w-5 h-5" />,
  },
];

/**
 * 알림 설정 창. 종류별로 켜고 끈다.
 *
 * 끈 종류는 그 뒤로 알림이 쌓이지 않는다. (이미 받은 알림은 그대로 남는다)
 */
export function NotificationSettingsModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getNotificationSettings()
      .then(setSettings)
      .catch((e) => setError(e instanceof ApiError ? e.message : '알림 설정을 불러오지 못했습니다.'));
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    setError('');
    try {
      await updateNotificationSettings(settings);
      onSaved('알림 설정을 저장했습니다.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md p-6 md:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">알림 설정</h2>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {!settings && !error && <p className="text-sm text-gray-500 dark:text-gray-400">불러오는 중입니다...</p>}

        {settings && (
          <ul className="space-y-3">
            {ITEMS.map((item) => {
              const on = settings[item.key];
              return (
                <li key={item.key} className="flex items-center gap-4 rounded-2xl border border-gray-100 dark:border-gray-700 p-4">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 flex items-center justify-center flex-shrink-0">
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm">{item.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{item.description}</p>
                  </div>
                  {/* 켜고 끄는 스위치 */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={item.title}
                    onClick={() => setSettings({ ...settings, [item.key]: !on })}
                    className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 ${on ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span
                      className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <p className="text-xs text-gray-400 mt-4">끈 알림은 그 뒤로 쌓이지 않아요. 이미 받은 알림은 그대로 남아요.</p>

        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-3 font-semibold hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !settings}
            className="flex-1 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 font-semibold hover:shadow-lg hover:shadow-orange-500/50 disabled:opacity-60"
          >
            {saving ? '저장 중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
