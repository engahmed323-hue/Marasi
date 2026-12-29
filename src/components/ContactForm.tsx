import { FormEvent, useMemo, useState } from 'react';
import { Mail, MapPin, Phone, Printer, RotateCcw, X, Check, Copy } from 'lucide-react';
import { Language, UI_COPY } from '../data/marasiData';
import type { SiteCompany } from '../types/siteContent';

interface ContactFormProps {
  lang: Language;
  company: SiteCompany;
  selectedItems: string[];
  onRemoveItem: (item: string) => void;
  onClearItems: () => void;
}

interface FormState {
  name: string;
  email: string;
  phone: string;
  division: 'both' | 'services' | 'supplies';
  notes: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  notes?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+]?[\d\s()-]{8,20}$/;

export function ContactForm({
  lang,
  company,
  selectedItems,
  onRemoveItem,
  onClearItems,
}: ContactFormProps) {
  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    phone: '',
    division: 'both',
    notes: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [referenceCode, setReferenceCode] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const c = UI_COPY.contact;

  const summaryText = useMemo(() => {
    const divisionLabel = c.fields.divOptions[form.division][lang];
    const lines = [
      `${company.name[lang]}`,
      `${lang === 'ar' ? 'رقم الطلب المرجعي' : 'Reference'}: ${referenceCode}`,
      `${lang === 'ar' ? 'التاريخ' : 'Date'}: ${submittedAt ?? ''}`,
      `${c.fields.name[lang]}: ${form.name}`,
      `${c.fields.email[lang]}: ${form.email}`,
      `${c.fields.phone[lang]}: ${form.phone}`,
      `${c.fields.division[lang]}: ${divisionLabel}`,
    ];
    if (selectedItems.length > 0) {
      lines.push(
        `${c.selectedHeading[lang]}: ${selectedItems.join(' | ')}`
      );
    }
    if (form.notes.trim()) {
      lines.push(`${c.fields.notes[lang]}: ${form.notes.trim()}`);
    }
    return lines.join('\n');
  }, [c, company, form, lang, referenceCode, selectedItems, submittedAt]);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (form.name.trim().length < 2) {
      next.name = c.errors.name[lang];
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      next.email = c.errors.email[lang];
    }
    if (!PHONE_PATTERN.test(form.phone.trim())) {
      next.phone = c.errors.phone[lang];
    }
    if (selectedItems.length === 0 && form.notes.trim().length < 5) {
      next.notes = c.errors.notes[lang];
    }
    return next;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const suffix = String(now.getTime()).slice(-4);
    setReferenceCode(`MRS-${dateStr.replace(/-/g, '')}-${suffix}`);
    setSubmittedAt(
      now.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleReset = () => {
    setSubmittedAt(null);
    setReferenceCode('');
    setCopied(false);
    setForm({
      name: '',
      email: '',
      phone: '',
      division: 'both',
      notes: '',
    });
    setErrors({});
    onClearItems();
  };

  return (
    <section
      id="contact"
      className="border-t border-[#DCE2EA] bg-white py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* Context Column */}
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-bold leading-tight text-[#0E2235] [text-wrap:balance] sm:text-4xl">
              {c.title[lang]}
            </h2>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-[#455869]">
              {c.subtitle[lang]}
            </p>

            {/* Selected Scope Items */}
            <div className="mt-8 border-t border-[#DCE2EA] pt-6">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#0E2235]">
                  {c.selectedHeading[lang]}
                </h3>
                {selectedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearItems}
                    className="cursor-pointer text-xs font-medium text-[#6C7D8C] underline underline-offset-4 transition-colors hover:text-[#0E2235]"
                  >
                    {lang === 'ar' ? 'مسح الاختيارات' : 'Clear all'}
                  </button>
                )}
              </div>

              {selectedItems.length === 0 ? (
                <p className="mt-3 text-sm leading-relaxed text-[#5B6E7D]">
                  {c.selectedEmpty[lang]}
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#EEF1F5] border-y border-[#EEF1F5]">
                  {selectedItems.map((item) => (
                    <li
                      key={item}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm text-[#172636]"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item)}
                        aria-label={`${lang === 'ar' ? 'إزالة' : 'Remove'} ${item}`}
                        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded text-[#6C7D8C] transition-colors hover:bg-[#F6F7F9] hover:text-[#0E2235]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Headquarters Quick Reference */}
            <div className="mt-8 space-y-2.5 border-t border-[#DCE2EA] pt-6 text-sm text-[#3D5161]">
              <div className="flex items-center gap-2 font-semibold text-[#0E2235]">
                <MapPin className="h-4 w-4 text-[#B38A42]" aria-hidden="true" />
                <span>{company.address[lang]}</span>
              </div>
              {company.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#B38A42]" aria-hidden="true" />
                  <a
                    href={`tel:${company.phone.replace(/\s+/g, '')}`}
                    dir="ltr"
                    className="font-mono tabular-nums text-[#0E2235] hover:underline"
                  >
                    {company.phone}
                  </a>
                </div>
              )}
              {company.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#B38A42]" aria-hidden="true" />
                  <a
                    href={`mailto:${company.email}`}
                    dir="ltr"
                    className="text-[#0E2235] hover:underline"
                  >
                    {company.email}
                  </a>
                </div>
              )}
              <p className="text-xs leading-relaxed text-[#5B6E7D]">
                {UI_COPY.strip.taxLabel[lang]}:{' '}
                <span className="font-mono tabular-nums text-[#0E2235]">
                  {company.taxRegistrationNumber ||
                    UI_COPY.strip.taxPending[lang]}
                </span>
              </p>
            </div>
          </div>

          {/* Form / Summary Column */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#DCE2EA] bg-[#F6F7F9] p-6 sm:p-8">
              {submittedAt ? (
                <div className="space-y-6">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E2235] text-white">
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#0E2235]">
                        {c.successTitle[lang]}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#455869]">
                        {c.successDesc[lang]}
                      </p>
                    </div>
                  </div>

                  <dl className="divide-y divide-[#DCE2EA] border-y border-[#DCE2EA] text-sm">
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-[#5B6E7D]">
                        {lang === 'ar' ? 'رقم الطلب المرجعي' : 'Reference ID'}
                      </dt>
                      <dd className="font-mono font-medium tabular-nums text-[#0E2235]">
                        {referenceCode}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-[#5B6E7D]">{c.fields.name[lang]}</dt>
                      <dd className="font-medium text-[#0E2235]">{form.name}</dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-[#5B6E7D]">{c.fields.email[lang]}</dt>
                      <dd className="font-mono text-[#0E2235]" dir="ltr">
                        {form.email}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-[#5B6E7D]">{c.fields.phone[lang]}</dt>
                      <dd className="font-mono tabular-nums text-[#0E2235]" dir="ltr">
                        {form.phone}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-[#5B6E7D]">{c.fields.division[lang]}</dt>
                      <dd className="font-medium text-[#0E2235]">
                        {c.fields.divOptions[form.division][lang]}
                      </dd>
                    </div>
                    {selectedItems.length > 0 && (
                      <div className="space-y-1 py-3">
                        <dt className="text-[#5B6E7D]">
                          {c.selectedHeading[lang]}
                        </dt>
                        <dd className="text-[#0E2235]">
                          {selectedItems.join(' · ')}
                        </dd>
                      </div>
                    )}
                    {form.notes.trim() && (
                      <div className="space-y-1 py-3">
                        <dt className="text-[#5B6E7D]">{c.fields.notes[lang]}</dt>
                        <dd className="whitespace-pre-line text-[#0E2235]">
                          {form.notes.trim()}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-wrap items-center gap-3 print:hidden">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md bg-[#0E2235] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1A3856]"
                    >
                      {copied ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{copied ? c.copiedBtn[lang] : c.copyBtn[lang]}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-[#CBD4DF] bg-white px-4 py-2 text-sm font-medium text-[#0E2235] transition-colors hover:bg-[#EEF1F5]"
                    >
                      <Printer className="h-4 w-4" aria-hidden="true" />
                      <span>{c.printBtn[lang]}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#455869] transition-colors hover:text-[#0E2235]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>{c.resetBtn[lang]}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div>
                    <label
                      htmlFor="rfq-name"
                      className="mb-1.5 block text-sm font-medium text-[#0E2235]"
                    >
                      {c.fields.name[lang]}
                    </label>
                    <input
                      id="rfq-name"
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, name: e.target.value }));
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder={c.fields.namePlaceholder[lang]}
                      className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-[#172636] placeholder:text-[#8696A5] transition-colors focus:border-[#0E2235] focus:outline-none ${
                        errors.name ? 'border-red-600' : 'border-[#CBD4DF]'
                      }`}
                    />
                    {errors.name && (
                      <p className="mt-1.5 text-xs font-medium text-red-700">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="rfq-email"
                        className="mb-1.5 block text-sm font-medium text-[#0E2235]"
                      >
                        {c.fields.email[lang]}
                      </label>
                      <input
                        id="rfq-email"
                        type="email"
                        dir="ltr"
                        value={form.email}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, email: e.target.value }));
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="name@company.com"
                        className={`w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-[#172636] placeholder:text-[#8696A5] transition-colors focus:border-[#0E2235] focus:outline-none ${
                          errors.email ? 'border-red-600' : 'border-[#CBD4DF]'
                        }`}
                      />
                      {errors.email && (
                        <p className="mt-1.5 text-xs font-medium text-red-700">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="rfq-phone"
                        className="mb-1.5 block text-sm font-medium text-[#0E2235]"
                      >
                        {c.fields.phone[lang]}
                      </label>
                      <input
                        id="rfq-phone"
                        type="tel"
                        dir="ltr"
                        value={form.phone}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, phone: e.target.value }));
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="+20 10 0000 0000"
                        className={`w-full rounded-md border bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#172636] placeholder:text-[#8696A5] transition-colors focus:border-[#0E2235] focus:outline-none ${
                          errors.phone ? 'border-red-600' : 'border-[#CBD4DF]'
                        }`}
                      />
                      {errors.phone && (
                        <p className="mt-1.5 text-xs font-medium text-red-700">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rfq-division"
                      className="mb-1.5 block text-sm font-medium text-[#0E2235]"
                    >
                      {c.fields.division[lang]}
                    </label>
                    <select
                      id="rfq-division"
                      value={form.division}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          division: e.target.value as FormState['division'],
                        }))
                      }
                      className="w-full cursor-pointer rounded-md border border-[#CBD4DF] bg-white px-3.5 py-2.5 text-sm text-[#172636] transition-colors focus:border-[#0E2235] focus:outline-none"
                    >
                      <option value="both">{c.fields.divOptions.both[lang]}</option>
                      <option value="services">
                        {c.fields.divOptions.services[lang]}
                      </option>
                      <option value="supplies">
                        {c.fields.divOptions.supplies[lang]}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="rfq-notes"
                      className="mb-1.5 block text-sm font-medium text-[#0E2235]"
                    >
                      {c.fields.notes[lang]}
                    </label>
                    <textarea
                      id="rfq-notes"
                      rows={4}
                      value={form.notes}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, notes: e.target.value }));
                        if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
                      }}
                      placeholder={c.fields.notesPlaceholder[lang]}
                      className={`w-full resize-y rounded-md border bg-white px-3.5 py-2.5 text-sm text-[#172636] placeholder:text-[#8696A5] transition-colors focus:border-[#0E2235] focus:outline-none ${
                        errors.notes ? 'border-red-600' : 'border-[#CBD4DF]'
                      }`}
                    />
                    {errors.notes && (
                      <p className="mt-1.5 text-xs font-medium text-red-700">
                        {errors.notes}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-md bg-[#0E2235] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1A3856] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B38A42] sm:w-auto"
                  >
                    {c.submit[lang]}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
