import { useState, useRef, FormEvent } from 'react';
import { X, Camera, Trash2 } from 'lucide-react';
import { ApiError } from '../api/client';
import { uploadFile, MAX_IMAGE_MB } from '../api/upload';
import { updateProfile, changePassword, MyInfo } from '../api/auth';

/**
 * 프로필 수정 창.
 *
 * - 이름과 프로필 사진: 사진은 고르는 즉시 올리고(POST /api/uploads), 저장할 때 그 주소를 보낸다.
 * - 비밀번호 변경: 지금 비밀번호를 확인한 뒤 바꾼다. 입력하지 않으면 바꾸지 않는다.
 *
 * 이메일은 로그인 아이디라 여기서 바꾸지 않는다.
 */
export function ProfileEditModal({
  info,
  onClose,
  onSaved,
}: {
  info: MyInfo;
  onClose: () => void;
  onSaved: (updated: MyInfo, message: string) => void;
}) {
  const [userName, setUserName] = useState(info.user_name);
  const [profileImage, setProfileImage] = useState(info.profile_image ?? '');
  const [uploading, setUploading] = useState<number | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const handlePickImage = async (file: File) => {
    setError('');
    if (!file.type.startsWith('image/') || file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setError(`사진(jpg, png, gif, webp)만, ${MAX_IMAGE_MB}MB 까지 올릴 수 있습니다.`);
      return;
    }
    setUploading(0);
    try {
      const result = await uploadFile(file, setUploading);
      setProfileImage(result.url);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '사진을 올리지 못했습니다.');
    } finally {
      setUploading(null);
    }
  };

  const wantsPasswordChange = currentPassword || newPassword || newPasswordConfirm;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!userName.trim()) {
      setError('이름을 입력해주세요.');
      return;
    }
    if (uploading !== null) {
      setError('사진을 올리는 중입니다. 잠시 후 저장해주세요.');
      return;
    }
    if (wantsPasswordChange) {
      if (!currentPassword || !newPassword || !newPasswordConfirm) {
        setError('비밀번호를 바꾸려면 세 칸을 모두 입력해주세요.');
        return;
      }
      if (newPassword !== newPasswordConfirm) {
        setError('새 비밀번호와 확인이 다릅니다.');
        return;
      }
    }

    setSaving(true);
    try {
      // 비밀번호를 먼저 바꾼다. 지금 비밀번호가 틀리면 프로필도 저장하지 않고 멈춘다.
      if (wantsPasswordChange) {
        await changePassword({
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirm: newPasswordConfirm,
        });
      }
      const updated = await updateProfile({ user_name: userName.trim(), profile_image: profileImage });
      onSaved(updated, wantsPasswordChange ? '프로필과 비밀번호를 바꿨습니다.' : '프로필을 바꿨습니다.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.fieldErrors.length > 0 ? err.fieldErrors.map((f) => f.message).join(' ') : err.message);
      } else {
        setError('저장하지 못했습니다.');
      }
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl px-4 py-3 border border-gray-200 dark:border-gray-700 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-900/40 outline-none transition-all';
  const labelClass = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5';

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 md:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">프로필 수정</h2>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 프로필 사진 */}
          <div className="flex flex-col items-center">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white text-4xl font-bold overflow-hidden">
                {profileImage ? (
                  <img src={profileImage} alt="프로필 사진" className="w-full h-full object-cover" />
                ) : (
                  userName.charAt(0) || '?'
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading !== null}
                title="사진 바꾸기"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white dark:bg-gray-700 shadow border border-gray-200 dark:border-gray-600 flex items-center justify-center text-gray-600 dark:text-gray-200 hover:text-orange-600"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            {uploading !== null && <p className="text-xs text-orange-600 mt-2">{uploading}% 올리는 중...</p>}
            {profileImage && uploading === null && (
              <button
                type="button"
                onClick={() => setProfileImage('')}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 mt-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                사진 지우기
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handlePickImage(file);
                e.target.value = '';
              }}
            />
          </div>

          <div>
            <label className={labelClass}>이름</label>
            <input value={userName} onChange={(e) => setUserName(e.target.value)} maxLength={50} className={inputClass} />
          </div>

          <div>
            <label className={labelClass}>이메일</label>
            <input value={info.email} disabled className={`${inputClass} opacity-60`} />
            <p className="text-xs text-gray-400 mt-1">이메일은 로그인 아이디라 바꿀 수 없습니다.</p>
          </div>

          {/* 비밀번호 변경 (선택) */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-700 space-y-3">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              비밀번호 변경 <span className="font-normal text-gray-400">(바꿀 때만 입력)</span>
            </p>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="지금 비밀번호"
              autoComplete="current-password"
              className={inputClass}
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="새 비밀번호 (영문+숫자 8~20자)"
              autoComplete="new-password"
              className={inputClass}
            />
            <input
              type="password"
              value={newPasswordConfirm}
              onChange={(e) => setNewPasswordConfirm(e.target.value)}
              placeholder="새 비밀번호 확인"
              autoComplete="new-password"
              className={inputClass}
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-3 font-semibold hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 font-semibold hover:shadow-lg hover:shadow-orange-500/50 disabled:opacity-60"
            >
              {saving ? '저장 중...' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
