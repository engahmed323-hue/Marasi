import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  Download,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Package,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type { Language, ServiceCategory, ServiceItem } from '../data/marasiData';
import { isSafeDisplayUrl, type SiteContent, type SiteImages } from '../types/siteContent';
import { cloneSiteContent, getDefaultSiteContent } from '../utils/defaultContent';

type AdminTab = 'company' | 'services' | 'supplies' | 'images' | 'security';

interface AdminPanelProps {
  open: boolean;
  lang: Language;
  token: string;
  envOverride: boolean;
  content: SiteContent;
  onClose: () => void;
  onSaved: (updated: SiteContent) => void;
  onLogout: () => void;
  onSessionExpired: () => void;
}

const IMAGE_SLOTS: {
  key: keyof SiteImages;
  ar: string;
  en: string;
}[] = [
  { key: 'logo', ar: 'شعار الشركة (اللوجو)', en: 'Company Logo' },
  { key: 'hero', ar: 'الصورة الرئيسية (الواجهة)', en: 'Hero Banner Image' },
  { key: 'valvesPumps', ar: 'صورة البلوف والطلمبات', en: 'Valves & Pumps Image' },
  {
    key: 'exchangerBearing',
    ar: 'صورة المبادلات وكراسي التحميل',
    en: 'Exchangers & Bearings Image',
  },
  { key: 'supplies', ar: 'صورة قسم التوريدات', en: 'Supplies Depot Image' },
];

const SERVICE_CAT_OPTIONS: {
  id: Exclude<ServiceCategory, 'all'>;
  ar: string;
  en: string;
}[] = [
  { id: 'valves', ar: 'البلوف', en: 'Valves' },
  { id: 'pumps', ar: 'الطلمبات والمضخات', en: 'Pumps' },
  { id: 'thermal', ar: 'المبادلات والغلايات', en: 'Exchangers & Boilers' },
  { id: 'bearings', ar: 'كراسي التحميل', en: 'Babbitt Bearings' },
];

function reindex(items: ServiceItem[]): ServiceItem[] {
  return items.map((item, i) => ({
    ...item,
    index: String(i + 1).padStart(2, '0'),
  }));
}

export function AdminPanel({
  open,
  lang,
  token,
  envOverride,
  content,
  onClose,
  onSaved,
  onLogout,
  onSessionExpired,
}: AdminPanelProps) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<AdminTab>('company');
  const [draft, setDraft] = useState<SiteContent>(() => cloneSiteContent(content));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [uploadingKey, setUploadingKey] = useState<keyof SiteImages | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Reset confirmation
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(cloneSiteContent(content));
      setDirty(false);
      setStatusMsg(null);
      setPwMsg(null);
      setConfirmReset(false);
    }
  }, [open, content]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const updateDraft = (updater: (prev: SiteContent) => SiteContent) => {
    setDraft((prev) => updater(prev));
    setDirty(true);
    setStatusMsg(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        content?: SiteContent;
        error?: string;
      };
      if (!res.ok || !data.content) {
        setStatusMsg({
          type: 'err',
          text: isAr
            ? 'تعذر حفظ التعديلات. تحقق من صحة البريد الإلكتروني ورقم الهاتف والصور.'
            : 'Could not save changes. Please verify email, phone, and image fields.',
        });
        return;
      }
      setDraft(cloneSiteContent(data.content));
      setDirty(false);
      onSaved(data.content);
      setStatusMsg({
        type: 'ok',
        text: isAr ? 'تم حفظ التعديلات ونشرها على الموقع.' : 'Changes saved and published.',
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: isAr ? 'حدث خطأ أثناء الاتصال بالخادم.' : 'Network error while saving.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (
    slot: keyof SiteImages,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setStatusMsg({
        type: 'err',
        text: isAr
          ? 'يرجى اختيار صورة بصيغة PNG أو JPG أو WEBP فقط.'
          : 'Only PNG, JPG, or WEBP images are supported.',
      });
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setStatusMsg({
        type: 'err',
        text: isAr
          ? 'حجم الصورة كبير جداً. الحد الأقصى 4.5 ميجابايت.'
          : 'Image is too large. Maximum size is 4.5 MB.',
      });
      return;
    }

    setUploadingKey(slot);
    setStatusMsg(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('read_error'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });

      if (res.status === 401) {
        onSessionExpired();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { url?: string };
      if (!res.ok || !data.url) {
        setStatusMsg({
          type: 'err',
          text: isAr ? 'فشل رفع الصورة. تأكد من صلاحيتها.' : 'Image upload failed.',
        });
        return;
      }

      updateDraft((prev) => ({
        ...prev,
        images: { ...prev.images, [slot]: data.url! },
      }));
      setStatusMsg({
        type: 'ok',
        text: isAr
          ? 'تم رفع الصورة. اضغط "حفظ التعديلات" لتطبيقها على الموقع.'
          : 'Image uploaded. Click "Save Changes" to publish it.',
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: isAr ? 'حدث خطأ أثناء قراءة أو رفع الصورة.' : 'Error reading or uploading image.',
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.trim().length < 4) {
      setPwMsg({
        type: 'err',
        text: isAr
          ? 'كلمة المرور الجديدة يجب ألا تقل عن 4 أحرف أو أرقام.'
          : 'New password must be at least 4 characters.',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwMsg({
        type: 'err',
        text: isAr ? 'كلمتا المرور غير متطابقتين.' : 'New passwords do not match.',
      });
      return;
    }
    setPwLoading(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.status === 401) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (data.error === 'wrong_current_password') {
          setPwMsg({
            type: 'err',
            text: isAr ? 'كلمة المرور الحالية غير صحيحة.' : 'Current password is incorrect.',
          });
          return;
        }
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        setPwMsg({
          type: 'err',
          text: isAr ? 'تعذر تغيير كلمة المرور.' : 'Failed to change password.',
        });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwMsg({
        type: 'ok',
        text: isAr ? 'تم تغيير كلمة المرور بنجاح.' : 'Password updated successfully.',
      });
    } catch {
      setPwMsg({
        type: 'err',
        text: isAr ? 'تعذر الاتصال بالخادم.' : 'Network error.',
      });
    } finally {
      setPwLoading(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'marasi-site-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SiteContent;
      if (
        !parsed.company ||
        !parsed.images ||
        !Array.isArray(parsed.services) ||
        !Object.values(parsed.images).every(
          (val) => typeof val === 'string' && isSafeDisplayUrl(val)
        )
      ) {
        throw new Error('bad_format');
      }
      setDraft(cloneSiteContent(parsed));
      setDirty(true);
      setStatusMsg({
        type: 'ok',
        text: isAr
          ? 'تم تحميل النسخة الاحتياطية. اضغط "حفظ التعديلات" لتطبيقها.'
          : 'Backup loaded. Click "Save Changes" to publish.',
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: isAr ? 'ملف النسخة الاحتياطية غير صالح.' : 'Invalid backup file.',
      });
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        setStatusMsg({
          type: 'err',
          text: isAr ? 'تعذر استعادة الإعدادات الافتراضية.' : 'Reset failed.',
        });
        return;
      }
      const defaults = getDefaultSiteContent();
      setDraft(cloneSiteContent(defaults));
      setDirty(false);
      setConfirmReset(false);
      onSaved(defaults);
      setStatusMsg({
        type: 'ok',
        text: isAr ? 'تمت استعادة البيانات الافتراضية.' : 'Default content restored.',
      });
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: AdminTab; ar: string; en: string; icon: typeof Building2 }[] = [
    { id: 'company', ar: 'بيانات الشركة', en: 'Company', icon: Building2 },
    { id: 'services', ar: 'الخدمات', en: 'Services', icon: Wrench },
    { id: 'supplies', ar: 'التوريدات', en: 'Supplies', icon: Package },
    { id: 'images', ar: 'الصور والشعار', en: 'Images', icon: ImageIcon },
    { id: 'security', ar: 'كلمة المرور والنسخ', en: 'Security', icon: KeyRound },
  ];

  const defaults = getDefaultSiteContent();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1826]/70 p-2 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'لوحة تحكم الإدارة' : 'Admin Control Panel'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#DCE2EA] bg-[#F6F7F9] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-[#DCE2EA] bg-[#0E2235] px-5 py-4 text-white">
          <div>
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'لوحة تحكم مراسي' : 'Marasi Admin Panel'}
            </h2>
            <p className="text-xs text-[#C8D4E0]">
              {isAr
                ? 'تعديل بيانات الشركة، الأقسام، الصور، وكلمة المرور'
                : 'Manage company info, divisions, images, and password'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isAr ? 'خروج' : 'Sign Out'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto border-b border-[#DCE2EA] bg-white px-3 sm:px-5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-medium transition-colors ${
                  active
                    ? 'border-[#B38A42] text-[#0E2235]'
                    : 'border-transparent text-[#5B6E7D] hover:text-[#0E2235]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? t.ar : t.en}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* COMPANY TAB */}
          {tab === 'company' && (
            <div className="space-y-6 rounded-xl border border-[#DCE2EA] bg-white p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'اسم الشركة (عربي)' : 'Company Name (AR)'}
                  </label>
                  <input
                    type="text"
                    value={draft.company.name.ar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          name: { ...p.company.name, ar: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'اسم الشركة (إنجليزي)' : 'Company Name (EN)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.company.name.en}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          name: { ...p.company.name, en: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'الاسم المختصر في الهيدر (عربي)' : 'Header Wordmark (AR)'}
                  </label>
                  <input
                    type="text"
                    value={draft.company.shortName.ar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          shortName: { ...p.company.shortName, ar: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'الاسم المختصر في الهيدر (إنجليزي)' : 'Header Wordmark (EN)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.company.shortName.en}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          shortName: { ...p.company.shortName, en: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#EEF1F5] pt-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'رقم السجل الضريبي' : 'Tax Registration Number'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.company.taxRegistrationNumber}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          taxRegistrationNumber: e.target.value,
                        },
                      }))
                    }
                    placeholder="000-000-000"
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'رقم الهاتف (اختياري)' : 'Phone Number (Optional)'}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={draft.company.phone}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: { ...p.company, phone: e.target.value },
                      }))
                    }
                    placeholder="+20 10 0000 0000"
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'البريد الإلكتروني الرسمي (اختياري)' : 'Official Email (Optional)'}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={draft.company.email}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: { ...p.company, email: e.target.value },
                      }))
                    }
                    placeholder="info@marasi.com"
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'المنطقة / المدينة (عربي)' : 'District (AR)'}
                  </label>
                  <input
                    type="text"
                    value={draft.company.district.ar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          district: { ...p.company.district, ar: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'العنوان الكامل (عربي)' : 'Full Address (AR)'}
                  </label>
                  <input
                    type="text"
                    value={draft.company.address.ar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          address: { ...p.company.address, ar: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'العنوان الكامل (إنجليزي)' : 'Full Address (EN)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.company.address.en}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          address: { ...p.company.address, en: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4 border-t border-[#EEF1F5] pt-5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'عنوان نبذة النشاط (عربي)' : 'Activity Headline (AR)'}
                  </label>
                  <input
                    type="text"
                    value={draft.company.activityTitle.ar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          activityTitle: {
                            ...p.company.activityTitle,
                            ar: e.target.value,
                          },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'الفقرة الأولى عن النشاط (عربي)' : 'Activity Paragraph 1 (AR)'}
                  </label>
                  <textarea
                    rows={3}
                    value={draft.company.activityBody1.ar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          activityBody1: {
                            ...p.company.activityBody1,
                            ar: e.target.value,
                          },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0E2235]">
                    {isAr ? 'الفقرة الثانية عن النشاط (عربي)' : 'Activity Paragraph 2 (AR)'}
                  </label>
                  <textarea
                    rows={3}
                    value={draft.company.activityBody2.ar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        company: {
                          ...p.company,
                          activityBody2: {
                            ...p.company.activityBody2,
                            ar: e.target.value,
                          },
                        },
                      }))
                    }
                    className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SERVICES TAB */}
          {tab === 'services' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#455869]">
                  {isAr
                    ? `إجمالي الخدمات: ${draft.services.length}`
                    : `Total services: ${draft.services.length}`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      services: reindex([
                        ...p.services,
                        {
                          id: `service-${Date.now()}`,
                          index: String(p.services.length + 1).padStart(2, '0'),
                          category: 'valves',
                          technicalLabel: 'Industrial Maintenance Service',
                          title: { ar: 'خدمة صيانة جديدة', en: 'New Maintenance Service' },
                          description: {
                            ar: 'وصف تفصيلي لنطاق الخدمة الفنية.',
                            en: 'Detailed description of the technical service scope.',
                          },
                          highlights: {
                            ar: ['فحص دقيق', 'اختبار جودة'],
                            en: ['Inspection', 'Quality Check'],
                          },
                        },
                      ]),
                    }))
                  }
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0E2235] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1A3856]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isAr ? 'إضافة خدمة جديدة' : 'Add Service'}</span>
                </button>
              </div>

              {draft.services.map((service, idx) => (
                <div
                  key={service.id}
                  className="space-y-4 rounded-xl border border-[#DCE2EA] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1F5] pb-3">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#96702F]">
                      {service.index}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          updateDraft((p) => {
                            const next = [...p.services];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            return { ...p, services: reindex(next) };
                          })
                        }
                        aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-[#455869] hover:bg-[#F6F7F9] disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.services.length - 1}
                        onClick={() =>
                          updateDraft((p) => {
                            const next = [...p.services];
                            [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                            return { ...p, services: reindex(next) };
                          })
                        }
                        aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-[#455869] hover:bg-[#F6F7F9] disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            services: reindex(p.services.filter((s) => s.id !== service.id)),
                          }))
                        }
                        aria-label={isAr ? 'حذف الخدمة' : 'Delete service'}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#5B6E7D]">
                        {isAr ? 'عنوان الخدمة (عربي)' : 'Title (AR)'}
                      </label>
                      <input
                        type="text"
                        value={service.title.ar}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === service.id
                                ? { ...s, title: { ...s.title, ar: e.target.value } }
                                : s
                            ),
                          }))
                        }
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#5B6E7D]">
                        {isAr ? 'عنوان الخدمة (إنجليزي)' : 'Title (EN)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={service.title.en}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === service.id
                                ? { ...s, title: { ...s.title, en: e.target.value } }
                                : s
                            ),
                          }))
                        }
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#5B6E7D]">
                        {isAr ? 'التصنيف' : 'Category'}
                      </label>
                      <select
                        value={service.category}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === service.id
                                ? {
                                    ...s,
                                    category: e.target.value as Exclude<ServiceCategory, 'all'>,
                                  }
                                : s
                            ),
                          }))
                        }
                        className="w-full rounded-md border border-[#CBD4DF] bg-white px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                      >
                        {SERVICE_CAT_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {isAr ? opt.ar : opt.en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#5B6E7D]">
                        {isAr ? 'المصطلح الفني الإنجليزي' : 'Technical Label'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={service.technicalLabel}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === service.id
                                ? { ...s, technicalLabel: e.target.value }
                                : s
                            ),
                          }))
                        }
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[#5B6E7D]">
                        {isAr ? 'الوصف (عربي)' : 'Description (AR)'}
                      </label>
                      <textarea
                        rows={2}
                        value={service.description.ar}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === service.id
                                ? {
                                    ...s,
                                    description: { ...s.description, ar: e.target.value },
                                  }
                                : s
                            ),
                          }))
                        }
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-[#5B6E7D]">
                        {isAr
                          ? 'أبرز البنود (افصل بينها بفاصلة ,)'
                          : 'Highlights (comma-separated, AR)'}
                      </label>
                      <input
                        type="text"
                        value={service.highlights.ar.join(', ')}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === service.id
                                ? {
                                    ...s,
                                    highlights: {
                                      ...s.highlights,
                                      ar: e.target.value
                                        .split(/[,،]/)
                                        .map((x) => x.trim())
                                        .filter(Boolean),
                                    },
                                  }
                                : s
                            ),
                          }))
                        }
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SUPPLIES TAB */}
          {tab === 'supplies' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#455869]">
                  {isAr
                    ? `أقسام التوريدات: ${draft.supplyCategories.length}`
                    : `Supply categories: ${draft.supplyCategories.length}`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      supplyCategories: [
                        ...p.supplyCategories,
                        {
                          id: `supply-${Date.now()}`,
                          index: String(p.supplyCategories.length + 1).padStart(2, '0'),
                          title: { ar: 'فئة توريدات جديدة', en: 'New Supply Category' },
                          subtitle: {
                            ar: 'وصف مختصر للفئة',
                            en: 'Short category description',
                          },
                          items: [
                            {
                              name: { ar: 'بند توريد جديد', en: 'New Supply Item' },
                              detail: { ar: 'وصف البند ومواصفاته.', en: 'Item specifications.' },
                            },
                          ],
                        },
                      ],
                    }))
                  }
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0E2235] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1A3856]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isAr ? 'إضافة فئة توريدات' : 'Add Category'}</span>
                </button>
              </div>

              {draft.supplyCategories.map((cat, catIdx) => (
                <div
                  key={cat.id}
                  className="space-y-4 rounded-xl border border-[#DCE2EA] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1F5] pb-3">
                    <span className="font-mono text-xs font-semibold text-[#96702F]">
                      {String(catIdx + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          supplyCategories: p.supplyCategories
                            .filter((c) => c.id !== cat.id)
                            .map((c, i) => ({
                              ...c,
                              index: String(i + 1).padStart(2, '0'),
                            })),
                        }))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isAr ? 'حذف الفئة' : 'Delete Category'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={cat.title.ar}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          supplyCategories: p.supplyCategories.map((c) =>
                            c.id === cat.id
                              ? { ...c, title: { ...c.title, ar: e.target.value } }
                              : c
                          ),
                        }))
                      }
                      placeholder={isAr ? 'عنوان الفئة (عربي)' : 'Category Title (AR)'}
                      className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm font-semibold focus:border-[#0E2235] focus:outline-none"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={cat.title.en}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          supplyCategories: p.supplyCategories.map((c) =>
                            c.id === cat.id
                              ? { ...c, title: { ...c.title, en: e.target.value } }
                              : c
                          ),
                        }))
                      }
                      placeholder="Category Title (EN)"
                      className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm focus:border-[#0E2235] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={cat.subtitle.ar}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          supplyCategories: p.supplyCategories.map((c) =>
                            c.id === cat.id
                              ? { ...c, subtitle: { ...c.subtitle, ar: e.target.value } }
                              : c
                          ),
                        }))
                      }
                      placeholder={isAr ? 'وصف مختصر (عربي)' : 'Subtitle (AR)'}
                      className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 text-sm sm:col-span-2 focus:border-[#0E2235] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-3 border-t border-[#EEF1F5] pt-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-[#3D5161]">
                        {isAr ? 'بنود التوريد' : 'Supply Items'}
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            supplyCategories: p.supplyCategories.map((c) =>
                              c.id === cat.id
                                ? {
                                    ...c,
                                    items: [
                                      ...c.items,
                                      {
                                        name: { ar: 'بند جديد', en: 'New Item' },
                                        detail: { ar: 'وصف البند.', en: 'Item detail.' },
                                      },
                                    ],
                                  }
                                : c
                            ),
                          }))
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0E2235] hover:text-[#96702F]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إضافة بند' : 'Add Item'}</span>
                      </button>
                    </div>

                    {cat.items.map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        className="grid grid-cols-1 gap-2 rounded-lg border border-[#E6ECF2] bg-[#F6F7F9] p-3 sm:grid-cols-12"
                      >
                        <input
                          type="text"
                          value={item.name.ar}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              supplyCategories: p.supplyCategories.map((c) =>
                                c.id === cat.id
                                  ? {
                                      ...c,
                                      items: c.items.map((it, i) =>
                                        i === itemIdx
                                          ? {
                                              ...it,
                                              name: { ...it.name, ar: e.target.value },
                                            }
                                          : it
                                      ),
                                    }
                                  : c
                              ),
                            }))
                          }
                          placeholder={isAr ? 'اسم البند' : 'Item Name'}
                          className="rounded-md border border-[#CBD4DF] bg-white px-2.5 py-1.5 text-sm sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={item.detail.ar}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              supplyCategories: p.supplyCategories.map((c) =>
                                c.id === cat.id
                                  ? {
                                      ...c,
                                      items: c.items.map((it, i) =>
                                        i === itemIdx
                                          ? {
                                              ...it,
                                              detail: { ...it.detail, ar: e.target.value },
                                            }
                                          : it
                                      ),
                                    }
                                  : c
                              ),
                            }))
                          }
                          placeholder={isAr ? 'الوصف' : 'Description'}
                          className="rounded-md border border-[#CBD4DF] bg-white px-2.5 py-1.5 text-sm sm:col-span-7"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              supplyCategories: p.supplyCategories.map((c) =>
                                c.id === cat.id
                                  ? {
                                      ...c,
                                      items: c.items.filter((_, i) => i !== itemIdx),
                                    }
                                  : c
                              ),
                            }))
                          }
                          aria-label={isAr ? 'حذف البند' : 'Delete item'}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center justify-self-end rounded text-red-700 hover:bg-red-50 sm:col-span-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* IMAGES TAB */}
          {tab === 'images' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {IMAGE_SLOTS.map((slot) => (
                <div
                  key={slot.key}
                  className="flex flex-col gap-3 rounded-xl border border-[#DCE2EA] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0E2235]">
                      {isAr ? slot.ar : slot.en}
                    </h3>
                    {draft.images[slot.key] !== defaults.images[slot.key] && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            images: { ...p.images, [slot.key]: defaults.images[slot.key] },
                          }))
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#5B6E7D] hover:text-[#0E2235]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>{isAr ? 'استعادة الأصلية' : 'Restore'}</span>
                      </button>
                    )}
                  </div>

                  <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#EEF1F5] bg-[#F6F7F9]">
                    <img
                      src={draft.images[slot.key]}
                      alt={isAr ? slot.ar : slot.en}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full ${
                        slot.key === 'logo'
                          ? 'object-contain p-3 mix-blend-multiply'
                          : 'object-cover'
                      }`}
                    />
                  </div>

                  <label className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#0E2235] bg-white px-4 py-2 text-xs font-semibold text-[#0E2235] transition-colors hover:bg-[#0E2235] hover:text-white">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {uploadingKey === slot.key
                        ? isAr
                          ? 'جارٍ الرفع...'
                          : 'Uploading...'
                        : isAr
                          ? 'تحميل صورة من جهازك'
                          : 'Upload Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => handleImageUpload(slot.key, e)}
                      disabled={uploadingKey === slot.key}
                    />
                  </label>
                </div>
              ))}
            </div>
          )}

          {/* SECURITY & BACKUP TAB */}
          {tab === 'security' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[#DCE2EA] bg-white p-5 sm:p-6">
                <h3 className="font-display text-lg font-bold text-[#0E2235]">
                  {isAr ? 'تغيير كلمة مرور الإدارة' : 'Change Admin Password'}
                </h3>
                {envOverride ? (
                  <p className="mt-3 text-sm leading-relaxed text-[#455869]">
                    {isAr
                      ? 'كلمة المرور مُدارة حالياً عبر إعدادات الخادم (ADMIN_PASSCODE) ولا يمكن تعديلها من هنا.'
                      : 'Password is currently managed via server environment variable (ADMIN_PASSCODE).'}
                  </p>
                ) : (
                  <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#3D5161]">
                        {isAr ? 'كلمة المرور الحالية' : 'Current Password'}
                      </label>
                      <input
                        type="password"
                        dir="ltr"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 font-mono text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#3D5161]">
                        {isAr ? 'كلمة المرور الجديدة' : 'New Password'}
                      </label>
                      <input
                        type="password"
                        dir="ltr"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 font-mono text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#3D5161]">
                        {isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                      </label>
                      <input
                        type="password"
                        dir="ltr"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        required
                        className="w-full rounded-md border border-[#CBD4DF] px-3 py-2 font-mono text-sm focus:border-[#0E2235] focus:outline-none"
                      />
                    </div>

                    {pwMsg && (
                      <p
                        className={`rounded-md border px-3 py-2 text-xs font-medium ${
                          pwMsg.type === 'ok'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {pwMsg.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={pwLoading}
                      className="min-h-[40px] cursor-pointer rounded-md bg-[#0E2235] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1A3856] disabled:opacity-60"
                    >
                      {pwLoading
                        ? isAr
                          ? 'جارٍ التحديث...'
                          : 'Updating...'
                        : isAr
                          ? 'تحديث كلمة المرور'
                          : 'Update Password'}
                    </button>
                  </form>
                )}
              </div>

              <div className="space-y-5 rounded-xl border border-[#DCE2EA] bg-white p-5 sm:p-6">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0E2235]">
                    {isAr ? 'النسخ الاحتياطي والاستعادة' : 'Backup & Reset'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5B6E7D]">
                    {isAr
                      ? 'احفظ نسخة من جميع بيانات الموقع وأقسامه أو استعد المحتوى الأصلي.'
                      : 'Export a JSON backup of site data, import a backup, or restore defaults.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#CBD4DF] bg-white px-4 py-2 text-xs font-semibold text-[#0E2235] hover:bg-[#F6F7F9]"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isAr ? 'تصدير نسخة JSON' : 'Export Backup'}</span>
                  </button>

                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#CBD4DF] bg-white px-4 py-2 text-xs font-semibold text-[#0E2235] hover:bg-[#F6F7F9]">
                    <Upload className="h-4 w-4" />
                    <span>{isAr ? 'استيراد نسخة' : 'Import Backup'}</span>
                    <input
                      type="file"
                      accept="application/json"
                      className="sr-only"
                      onChange={handleImport}
                    />
                  </label>
                </div>

                <div className="border-t border-[#EEF1F5] pt-5">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>
                        {isAr ? 'استعادة المحتوى الافتراضي للموقع' : 'Reset to Defaults'}
                      </span>
                    </button>
                  ) : (
                    <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4">
                      <p className="text-xs font-medium text-red-800">
                        {isAr
                          ? 'سيتم مسح جميع التعديلات وإرجاع الأقسام والنصوص والصور للوضع الأصلي. هل أنت متأكد؟'
                          : 'This will revert all content edits and images to defaults. Continue?'}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleResetDefaults}
                          className="cursor-pointer rounded-md bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                        >
                          {isAr ? 'نعم، استعادة' : 'Yes, Reset'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="cursor-pointer rounded-md bg-white px-3.5 py-1.5 text-xs font-medium text-[#3D5161] border border-[#CBD4DF]"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE2EA] bg-white px-5 py-3.5">
          <div className="min-h-[20px] text-xs font-medium">
            {statusMsg ? (
              <span
                className={
                  statusMsg.type === 'ok'
                    ? 'inline-flex items-center gap-1.5 text-emerald-700'
                    : 'text-red-700'
                }
              >
                {statusMsg.type === 'ok' && <Check className="h-3.5 w-3.5" />}
                {statusMsg.text}
              </span>
            ) : dirty ? (
              <span className="text-[#96702F]">
                {isAr ? 'توجد تعديلات غير محفوظة' : 'You have unsaved changes'}
              </span>
            ) : (
              <span className="text-[#5B6E7D]">
                {isAr ? 'كل التغييرات محفوظة' : 'All changes saved'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] cursor-pointer rounded-md px-4 py-2 text-sm font-medium text-[#455869] hover:text-[#0E2235]"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
            <button
              type="button"
              disabled={saving || !dirty}
              onClick={handleSave}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#0E2235] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1A3856] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>
                {saving
                  ? isAr
                    ? 'جارٍ الحفظ...'
                    : 'Saving...'
                  : isAr
                    ? 'حفظ التعديلات'
                    : 'Save Changes'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
