import { FormEvent, useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import type { Language } from '../data/marasiData';

interface AdminLoginModalProps {
  open: boolean;
  lang: Language;
  configured: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, envOverride: boolean) => void;
}

export function AdminLoginModal({
  open,
  lang,
  configured,
  onClose,
  onAuthenticated,
}: AdminLoginModalProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isAr = lang === 'ar';

  useEffect(() => {
    if (!open) {
      setPassword('');
      setConfirmPassword('');
      setError('');
      setShowPassword(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isSetup = !configured;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.trim().length < 4) {
      setError(
        isAr
          ? 'يجب ألا تقل كلمة المرور عن 4 أحرف أو أرقام.'
          : 'Password must be at least 4 characters.'
      );
      return;
    }

    if (isSetup && password !== confirmPassword) {
      setError(
        isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.'
      );
      return;
    }

    setLoading(true);
    try {
      const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        envOverride?: boolean;
        error?: string;
      };

      if (!res.ok || !data.token) {
        if (data.error === 'wrong_password') {
          setError(isAr ? 'كلمة المرور غير صحيحة.' : 'Incorrect password.');
        } else if (data.error === 'too_many_attempts') {
          setError(
            isAr
              ? 'تم تجاوز عدد المحاولات. يرجى الانتظار بضع دقائق.'
              : 'Too many attempts. Please wait a few minutes.'
          );
        } else if (data.error === 'already_configured') {
          setError(
            isAr
              ? 'تم تعيين كلمة المرور بالفعل. أعد فتح النافذة للدخول.'
              : 'Password is already configured. Reopen to sign in.'
          );
        } else {
          setError(
            isAr
              ? 'تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.'
              : 'Unable to sign in. Please try again.'
          );
        }
        return;
      }

      onAuthenticated(data.token, Boolean(data.envOverride));
    } catch {
      setError(
        isAr
          ? 'تعذر الاتصال بالخادم.'
          : 'Unable to reach the server.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1826]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-[#DCE2EA] bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0E2235] text-[#C8A25D]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="admin-login-title"
                className="font-display text-xl font-bold text-[#0E2235]"
              >
                {isSetup
                  ? isAr
                    ? 'إعداد كلمة مرور الإدارة'
                    : 'Set Admin Password'
                  : isAr
                    ? 'دخول لوحة الإدارة'
                    : 'Admin Sign In'}
              </h2>
              <p className="mt-0.5 text-xs text-[#5B6E7D]">
                {isSetup
                  ? isAr
                    ? 'اعتماد أول كلمة مرور (مثال: 12345 أو أي كلمة أقوى).'
                    : 'Choose your initial admin password (min 4 characters).'
                  : isAr
                    ? 'أدخل كلمة المرور للتحكم في الأقسام والبيانات والصور.'
                    : 'Enter password to manage sections, details, and images.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#5B6E7D] transition-colors hover:bg-[#F6F7F9] hover:text-[#0E2235]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-password-input"
              className="mb-1.5 block text-sm font-medium text-[#0E2235]"
            >
              {isAr ? 'كلمة المرور' : 'Password'}
            </label>
            <div className="relative">
              <input
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoFocus
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                dir="ltr"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="•••••"
                className="w-full rounded-md border border-[#CBD4DF] bg-white px-3.5 py-2.5 pe-11 font-mono text-sm text-[#172636] focus:border-[#0E2235] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? isAr
                      ? 'إخفاء كلمة المرور'
                      : 'Hide password'
                    : isAr
                      ? 'إظهار كلمة المرور'
                      : 'Show password'
                }
                className="absolute inset-y-0 end-0 flex w-10 cursor-pointer items-center justify-center text-[#5B6E7D] hover:text-[#0E2235]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {isSetup && (
            <div>
              <label
                htmlFor="admin-confirm-password"
                className="mb-1.5 block text-sm font-medium text-[#0E2235]"
              >
                {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
              </label>
              <input
                id="admin-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="•••••"
                className="w-full rounded-md border border-[#CBD4DF] bg-white px-3.5 py-2.5 font-mono text-sm text-[#172636] focus:border-[#0E2235] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-xs font-medium text-red-700 border border-red-200">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] cursor-pointer rounded-md px-4 py-2 text-sm font-medium text-[#455869] hover:text-[#0E2235]"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[40px] cursor-pointer rounded-md bg-[#0E2235] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1A3856] disabled:opacity-60"
            >
              {loading
                ? isAr
                  ? 'جارٍ التحقق...'
                  : 'Verifying...'
                : isSetup
                  ? isAr
                    ? 'حفظ والدخول'
                    : 'Save & Sign In'
                  : isAr
                    ? 'دخول'
                    : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
