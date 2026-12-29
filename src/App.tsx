/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ArrowDown, Check, Globe, Lock, Plus, Settings2 } from 'lucide-react';
import { Header } from './components/Header';
import { MediaFrame } from './components/MediaFrame';
import { ContactForm } from './components/ContactForm';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanel } from './components/AdminPanel';
import {
  Language,
  SERVICE_CATEGORIES,
  ServiceCategory,
  UI_COPY,
} from './data/marasiData';
import type { SiteContent } from './types/siteContent';
import { getDefaultSiteContent } from './utils/defaultContent';

export default function App() {
  const [lang, setLang] = useState<Language>('ar');
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('all');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent>(() =>
    getDefaultSiteContent()
  );

  // Admin auth state (session token lives strictly in memory, never in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState<boolean>(false);
  const [adminEnvOverride, setAdminEnvOverride] = useState<boolean>(false);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [panelOpen, setPanelOpen] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    let active = true;
    fetch('/api/content')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { content?: SiteContent | null } | null) => {
        if (active && data?.content) {
          setSiteContent(data.content);
        }
      })
      .catch(() => {
        // Fallback smoothly to bundled defaults if server content is empty
      });

    fetch('/api/admin/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((status: { configured?: boolean; envOverride?: boolean } | null) => {
        if (active && status) {
          setAdminConfigured(Boolean(status.configured));
          setAdminEnvOverride(Boolean(status.envOverride));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const openAdminFlow = async () => {
    if (adminToken) {
      setPanelOpen(true);
      return;
    }
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const status = (await res.json()) as {
          configured?: boolean;
          envOverride?: boolean;
        };
        setAdminConfigured(Boolean(status.configured));
        setAdminEnvOverride(Boolean(status.envOverride));
      }
    } catch {
      // Proceed with cached status
    }
    setLoginModalOpen(true);
  };

  const handleAuthenticated = (token: string, envOverride: boolean) => {
    setAdminToken(token);
    setAdminConfigured(true);
    setAdminEnvOverride(envOverride);
    setLoginModalOpen(false);
    setPanelOpen(true);
  };

  const handleLogout = async () => {
    const token = adminToken;
    setAdminToken(null);
    setPanelOpen(false);
    if (token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  };

  const handleSessionExpired = () => {
    setAdminToken(null);
    setPanelOpen(false);
    setLoginModalOpen(true);
  };

  const scrollToContact = () => {
    const el = document.getElementById('contact');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleScopeItem = (label: string) => {
    setSelectedItems((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const removeScopeItem = (label: string) => {
    setSelectedItems((prev) => prev.filter((item) => item !== label));
  };

  const clearScopeItems = () => setSelectedItems([]);

  const { company, images, services, supplyCategories } = siteContent;

  const filteredServices =
    activeCategory === 'all'
      ? services
      : services.filter((service) => service.category === activeCategory);

  const taxValue =
    company.taxRegistrationNumber || UI_COPY.strip.taxPending[lang];

  return (
    <div id="top" className="min-h-screen bg-[#F6F7F9] text-[#172636]">
      <Header
        lang={lang}
        logoSrc={images.logo}
        companyName={company.name[lang]}
        shortName={company.shortName[lang]}
        onRequestQuote={scrollToContact}
      />

      <main>
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-[#0E2235]">
          <div className="relative min-h-[540px] w-full lg:min-h-[600px]">
            <MediaFrame
              src={images.hero}
              alt={
                lang === 'ar'
                  ? 'منشأة صناعية وهندسية تشمل المبادلات الحرارية والأنابيب وأبراج التبريد'
                  : 'Industrial energy facility with heat exchangers, piping manifolds, and cooling towers'
              }
              loading="eager"
              className="absolute inset-0 h-full w-full"
              imgClassName="object-center"
              fallbackTitle={company.name[lang]}
            />
            <div
              className={`absolute inset-0 ${
                lang === 'ar'
                  ? 'bg-gradient-to-l from-[#0A1826]/95 via-[#0E2235]/80 to-[#0E2235]/35'
                  : 'bg-gradient-to-r from-[#0A1826]/95 via-[#0E2235]/80 to-[#0E2235]/35'
              }`}
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0A1826]/85 via-transparent to-[#0A1826]/25"
              aria-hidden="true"
            />

            <div className="relative mx-auto flex min-h-[540px] max-w-7xl flex-col justify-between px-4 py-12 sm:px-6 lg:min-h-[600px] lg:px-8 lg:py-16">
              {/* Quiet metadata line + language & admin controls */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm font-medium tracking-wide text-[#E5D5B4]">
                  {company.district[lang]}
                  <span className="mx-2 opacity-60" aria-hidden="true">
                    ·
                  </span>
                  {lang === 'ar'
                    ? 'خدمات هندسية وتوريدات صناعية'
                    : 'Engineering Services & Industrial Supplies'}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={openAdminFlow}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-[#0E2235]/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:border-[#C8A25D] hover:text-[#F3ECDE]"
                  >
                    {adminToken ? (
                      <Settings2 className="h-3.5 w-3.5 text-[#C8A25D]" aria-hidden="true" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {adminToken
                        ? lang === 'ar'
                          ? 'لوحة الإدارة'
                          : 'Admin Panel'
                        : lang === 'ar'
                          ? 'دخول الإدارة'
                          : 'Admin Login'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-[#0E2235]/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:border-[#C8A25D] hover:text-[#F3ECDE]"
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{UI_COPY.hero.switchLang[lang]}</span>
                  </button>
                </div>
              </div>

              {/* Primary Hero Message */}
              <div className="my-10 max-w-3xl">
                <h1 className="font-display text-[clamp(2.25rem,4.2vw,3.75rem)] font-extrabold leading-[1.15] tracking-tight text-white [text-wrap:balance]">
                  {company.name[lang]}
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-[1.75] text-[#DCE4EC] sm:text-lg">
                  {UI_COPY.hero.subtitle[lang]}
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={scrollToContact}
                    className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-md bg-[#B38A42] px-6 py-2.5 text-sm font-semibold text-[#0A1826] transition-colors duration-150 hover:bg-[#C8A25D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {UI_COPY.hero.primaryCta[lang]}
                  </button>
                  <a
                    href="#services"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-md border border-white/30 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:border-white hover:bg-white/10"
                  >
                    <span>{UI_COPY.hero.secondaryCta[lang]}</span>
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div aria-hidden="true" />
            </div>
          </div>

          {/* Full-width Corporate Identity Strip */}
          <div className="border-t border-white/15 bg-[#0A1826]">
            <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-white/10 lg:rtl:divide-x-reverse">
              <div className="px-4 py-5 sm:px-6 lg:px-8">
                <p className="text-xs font-medium text-[#C8A25D]">
                  {UI_COPY.strip.div1Label[lang]}
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {UI_COPY.strip.div1Value[lang]}
                </p>
              </div>
              <div className="px-4 py-5 sm:px-6 lg:px-8">
                <p className="text-xs font-medium text-[#C8A25D]">
                  {UI_COPY.strip.div2Label[lang]}
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {UI_COPY.strip.div2Value[lang]}
                </p>
              </div>
              <div className="px-4 py-5 sm:px-6 lg:px-8">
                <p className="text-xs font-medium text-[#C8A25D]">
                  {UI_COPY.strip.addressLabel[lang]}
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {company.district[lang]}
                </p>
              </div>
              <div className="px-4 py-5 sm:px-6 lg:px-8">
                <p className="text-xs font-medium text-[#C8A25D]">
                  {UI_COPY.strip.taxLabel[lang]}
                </p>
                <p className="mt-1 font-mono text-sm font-medium tabular-nums text-white">
                  {taxValue}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* COMPANY ACTIVITY & OFFICIAL LOGO SHOWCASE */}
        <section id="activity" className="bg-[#F6F7F9] py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="text-sm font-semibold text-[#96702F]">
                  {UI_COPY.activity.sectionKicker[lang]}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#0E2235] [text-wrap:balance] sm:text-4xl">
                  {company.activityTitle[lang]}
                </h2>
                <p className="mt-5 max-w-prose text-base leading-[1.8] text-[#354859]">
                  {company.activityBody1[lang]}
                </p>
                <p className="mt-4 max-w-prose text-base leading-[1.8] text-[#455869]">
                  {company.activityBody2[lang]}
                </p>

                <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[#DCE2EA] pt-8 sm:grid-cols-2">
                  <a
                    href="#services"
                    className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B38A42]"
                  >
                    <p className="font-mono text-xs tabular-nums text-[#96702F]">
                      01
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#0E2235] transition-colors group-hover:text-[#96702F]">
                      {UI_COPY.strip.div1Value[lang]}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4E6172]">
                      {lang === 'ar'
                        ? 'البلوف، الطلمبات، المبادلات الحرارية، الغلايات، وكراسي التحميل Babbitt.'
                        : 'Valves, pumps, heat exchangers, boilers, and Babbitt bearings.'}
                    </p>
                  </a>

                  <a
                    href="#supplies"
                    className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B38A42]"
                  >
                    <p className="font-mono text-xs tabular-nums text-[#96702F]">
                      02
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#0E2235] transition-colors group-hover:text-[#96702F]">
                      {UI_COPY.strip.div2Value[lang]}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4E6172]">
                      {lang === 'ar'
                        ? 'مزيل الصدأ، الصنفرة، الشحوم، الزيوت الصناعية، وتوريد قطع الغيار.'
                        : 'Rust removers, abrasives, greases, industrial oils, and spare parts.'}
                    </p>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="flex h-full flex-col items-center justify-between rounded-xl border border-[#DCE2EA] bg-white p-8 text-center">
                  <p className="text-xs font-medium text-[#5B6E7D]">
                    {UI_COPY.activity.cardLabel[lang]}
                  </p>

                  <div className="my-6 flex w-full max-w-[300px] items-center justify-center">
                    <img
                      src={images.logo}
                      alt={
                        lang === 'ar'
                          ? 'شعار شركة مراسي للخدمات الهندسية والتوريدات'
                          : 'Marasi Engineering Services official logo'
                      }
                      referrerPolicy="no-referrer"
                      className="h-auto w-full object-contain mix-blend-multiply"
                    />
                  </div>

                  <div className="w-full border-t border-[#EEF1F5] pt-4 text-xs text-[#4E6172]">
                    <p className="font-semibold text-[#0E2235]">
                      {company.name[lang]}
                    </p>
                    <p className="mt-1">
                      {company.district[lang]}
                      <span className="mx-2 text-[#B8C4D0]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">{taxValue}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DIVISION 01: ENGINEERING & MAINTENANCE SERVICES */}
        <section
          id="services"
          className="border-t border-[#DCE2EA] bg-white py-20 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-bold leading-tight text-[#0E2235] [text-wrap:balance] sm:text-4xl">
                  {UI_COPY.services.title[lang]}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#455869]">
                  {UI_COPY.services.subtitle[lang]}
                </p>
              </div>

              <div
                role="tablist"
                aria-label={
                  lang === 'ar' ? 'تصفية الخدمات الهندسية' : 'Filter services'
                }
                className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F4F7] p-1"
              >
                {SERVICE_CATEGORIES.map((category) => {
                  const isActive = activeCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCategory(category.id)}
                      className={`min-h-[38px] cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#0E2235] text-white'
                          : 'text-[#3D5161] hover:text-[#0E2235]'
                      }`}
                    >
                      {category.label[lang]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              <figure className="overflow-hidden rounded-xl border border-[#DCE2EA] bg-[#F6F7F9]">
                <MediaFrame
                  src={images.valvesPumps}
                  alt={UI_COPY.services.valvesCaption[lang]}
                  className="aspect-[4/3] w-full"
                  fallbackTitle={UI_COPY.services.valvesCaption[lang]}
                />
                <figcaption className="px-5 py-3.5 text-xs font-medium text-[#455869]">
                  {UI_COPY.services.valvesCaption[lang]}
                </figcaption>
              </figure>

              <figure className="overflow-hidden rounded-xl border border-[#DCE2EA] bg-[#F6F7F9]">
                <MediaFrame
                  src={images.exchangerBearing}
                  alt={UI_COPY.services.bearingCaption[lang]}
                  className="aspect-[4/3] w-full"
                  fallbackTitle={UI_COPY.services.bearingCaption[lang]}
                />
                <figcaption className="px-5 py-3.5 text-xs font-medium text-[#455869]">
                  {UI_COPY.services.bearingCaption[lang]}
                </figcaption>
              </figure>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((service, idx) => {
                const label = service.title[lang];
                const isSelected = selectedItems.includes(label);
                const isFeatured =
                  activeCategory === 'all' && (idx === 0 || idx === 4);

                return (
                  <article
                    key={service.id}
                    className={`flex flex-col justify-between rounded-xl border border-[#DCE2EA] bg-[#F6F7F9]/60 p-6 transition-colors duration-150 hover:border-[#B38A42]/60 hover:bg-white ${
                      isFeatured ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-mono text-xs font-medium tabular-nums text-[#96702F]">
                          {service.index}
                        </span>
                        <span
                          dir="ltr"
                          className="truncate text-[11px] font-medium text-[#5B6E7D]"
                        >
                          {service.technicalLabel}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-xl font-bold leading-snug text-[#0E2235]">
                        {service.title[lang]}
                      </h3>

                      <p className="mt-3 text-sm leading-[1.75] text-[#455869]">
                        {service.description[lang]}
                      </p>

                      {service.highlights[lang].length > 0 && (
                        <p className="mt-4 text-xs font-medium text-[#3D5161]">
                          {service.highlights[lang].join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 border-t border-[#DCE2EA] pt-4">
                      <button
                        type="button"
                        onClick={() => toggleScopeItem(label)}
                        className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[#0E2235] text-white'
                            : 'border border-[#CBD4DF] bg-white text-[#0E2235] hover:border-[#0E2235]'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isSelected
                            ? UI_COPY.services.addedToRfq[lang]
                            : UI_COPY.services.addToRfq[lang]}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* DIVISION 02: INDUSTRIAL SUPPLIES & SPARE PARTS */}
        <section
          id="supplies"
          className="border-t border-[#DCE2EA] bg-[#EEF1F5] py-20 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold leading-tight text-[#0E2235] [text-wrap:balance] sm:text-4xl">
                {UI_COPY.supplies.title[lang]}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#455869]">
                {UI_COPY.supplies.subtitle[lang]}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
              <figure className="flex flex-col overflow-hidden rounded-xl border border-[#DCE2EA] bg-white lg:col-span-5">
                <MediaFrame
                  src={images.supplies}
                  alt={UI_COPY.supplies.imageCaption[lang]}
                  className="aspect-[4/3] w-full lg:aspect-auto lg:flex-1"
                  fallbackTitle={UI_COPY.supplies.imageCaption[lang]}
                />
                <figcaption className="border-t border-[#EEF1F5] px-5 py-4 text-xs font-medium leading-relaxed text-[#455869]">
                  {UI_COPY.supplies.imageCaption[lang]}
                </figcaption>
              </figure>

              <div className="flex flex-col justify-between divide-y divide-[#D4DCE6] rounded-xl border border-[#DCE2EA] bg-white p-6 sm:p-8 lg:col-span-7">
                {supplyCategories.map((group) => (
                  <div key={group.id} className="py-6 first:pt-0 last:pb-0">
                    <div>
                      <span className="font-mono text-xs font-medium tabular-nums text-[#96702F]">
                        {group.index}
                      </span>
                      <h3 className="mt-1 font-display text-2xl font-bold text-[#0E2235]">
                        {group.title[lang]}
                      </h3>
                      <p className="mt-1 text-sm text-[#4E6172]">
                        {group.subtitle[lang]}
                      </p>
                    </div>

                    <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                      {group.items.map((item, idx) => {
                        const itemLabel = item.name[lang];
                        const isAdded = selectedItems.includes(itemLabel);
                        return (
                          <li
                            key={`${group.id}-${idx}`}
                            className="flex flex-col justify-between border-t border-[#EEF1F5] pt-3"
                          >
                            <div>
                              <h4 className="text-sm font-bold text-[#0E2235]">
                                {item.name[lang]}
                              </h4>
                              <p className="mt-1 text-xs leading-relaxed text-[#526575]">
                                {item.detail[lang]}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleScopeItem(itemLabel)}
                              className={`mt-3 inline-flex w-fit cursor-pointer items-center gap-1 text-xs font-semibold transition-colors ${
                                isAdded
                                  ? 'text-[#96702F]'
                                  : 'text-[#0E2235] underline decoration-[#CBD4DF] underline-offset-4 hover:decoration-[#B38A42]'
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{UI_COPY.services.addedToRfq[lang]}</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{UI_COPY.supplies.requestSupply[lang]}</span>
                                </>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* OFFICIAL CORPORATE PROFILE & TAX REGISTRY BAND */}
        <section
          id="company"
          className="bg-[#0E2235] py-20 text-[#F1F5F8] lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold leading-tight text-white [text-wrap:balance] sm:text-4xl">
                {UI_COPY.profile.title[lang]}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#CBD6E2]">
                {UI_COPY.profile.subtitle[lang]}
              </p>
            </div>

            <dl className="mt-12 grid grid-cols-1 divide-y divide-white/15 border-y border-white/15 md:grid-cols-2 md:divide-y-0">
              <div className="py-6 md:border-b md:border-white/15 md:pe-8">
                <dt className="text-xs font-medium tracking-wide text-[#D4B370]">
                  {UI_COPY.profile.companyNameLabel[lang]}
                </dt>
                <dd className="mt-2 font-display text-xl font-bold text-white">
                  {company.name[lang]}
                </dd>
              </div>

              <div className="py-6 md:border-b md:border-s md:border-white/15 md:ps-8">
                <dt className="text-xs font-medium tracking-wide text-[#D4B370]">
                  {UI_COPY.profile.taxLabel[lang]}
                </dt>
                <dd className="mt-2 font-mono text-xl font-medium tabular-nums text-white">
                  {taxValue}
                </dd>
                {!company.taxRegistrationNumber && (
                  <p className="mt-1.5 text-xs text-[#AEBFCF]">
                    {UI_COPY.profile.taxNote[lang]}
                  </p>
                )}
              </div>

              <div className="py-6 md:pe-8">
                <dt className="text-xs font-medium tracking-wide text-[#D4B370]">
                  {UI_COPY.profile.addressLabel[lang]}
                </dt>
                <dd className="mt-2 text-lg font-semibold text-white">
                  {company.address[lang]}
                </dd>
              </div>

              <div className="py-6 md:border-s md:border-white/15 md:ps-8">
                <dt className="text-xs font-medium tracking-wide text-[#D4B370]">
                  {UI_COPY.profile.divisionsLabel[lang]}
                </dt>
                <dd className="mt-2 text-base font-medium leading-relaxed text-[#E4EBF2]">
                  {UI_COPY.profile.divisionsValue[lang]}
                </dd>
              </div>
              {(company.phone || company.email) && (
                <>
                  <div className="py-6 md:border-t md:border-white/15 md:pe-8">
                    <dt className="text-xs font-medium tracking-wide text-[#D4B370]">
                      {lang === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                    </dt>
                    <dd className="mt-2 font-mono text-lg tabular-nums text-white" dir="ltr">
                      {company.phone || '—'}
                    </dd>
                  </div>
                  <div className="py-6 md:border-s md:border-t md:border-white/15 md:ps-8">
                    <dt className="text-xs font-medium tracking-wide text-[#D4B370]">
                      {lang === 'ar' ? 'البريد الإلكتروني الرسمي' : 'Official Email'}
                    </dt>
                    <dd className="mt-2 text-lg text-white" dir="ltr">
                      {company.email || '—'}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        </section>

        {/* INTERACTIVE INQUIRY / RFQ FORM */}
        <ContactForm
          lang={lang}
          company={company}
          selectedItems={selectedItems}
          onRemoveItem={removeScopeItem}
          onClearItems={clearScopeItems}
        />
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#DCE2EA] bg-[#F6F7F9] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#DCE2EA] bg-white p-1">
                <img
                  src={images.logo}
                  alt={company.name[lang]}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </div>
              <div>
                <p className="font-display text-base font-bold text-[#0E2235]">
                  {company.name[lang]}
                </p>
                <p className="mt-0.5 text-xs text-[#526575]">
                  {company.address[lang]}
                </p>
              </div>
            </div>

            <nav
              aria-label={lang === 'ar' ? 'روابط التذييل' : 'Footer navigation'}
              className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#455869]"
            >
              <a href="#activity" className="hover:text-[#0E2235]">
                {UI_COPY.nav.activity[lang]}
              </a>
              <a href="#services" className="hover:text-[#0E2235]">
                {UI_COPY.nav.services[lang]}
              </a>
              <a href="#supplies" className="hover:text-[#0E2235]">
                {UI_COPY.nav.supplies[lang]}
              </a>
              <a href="#company" className="hover:text-[#0E2235]">
                {UI_COPY.nav.company[lang]}
              </a>
              <a href="#contact" className="hover:text-[#0E2235]">
                {UI_COPY.nav.contact[lang]}
              </a>
              <button
                type="button"
                onClick={openAdminFlow}
                className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0E2235] hover:text-[#96702F]"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {adminToken
                    ? lang === 'ar'
                      ? 'لوحة الإدارة'
                      : 'Admin Panel'
                    : lang === 'ar'
                      ? 'دخول الإدارة'
                      : 'Admin Login'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
                className="cursor-pointer font-medium text-[#96702F] hover:text-[#0E2235]"
              >
                {UI_COPY.hero.switchLang[lang]}
              </button>
            </nav>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-[#DCE2EA] pt-6 text-xs text-[#5B6E7D] sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {company.name[lang]}.{' '}
              {UI_COPY.footer.rights[lang]}
            </p>
            <p>
              {UI_COPY.strip.taxLabel[lang]}:{' '}
              <span className="font-mono tabular-nums text-[#354859]">
                {taxValue}
              </span>
            </p>
          </div>
        </div>
      </footer>

      {/* ADMIN LOGIN / FIRST-RUN SETUP MODAL */}
      <AdminLoginModal
        open={loginModalOpen}
        lang={lang}
        configured={adminConfigured}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {/* ADMIN CONTROL PANEL */}
      {adminToken && (
        <AdminPanel
          open={panelOpen}
          lang={lang}
          token={adminToken}
          envOverride={adminEnvOverride}
          content={siteContent}
          onClose={() => setPanelOpen(false)}
          onSaved={(updated) => setSiteContent(updated)}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
        />
      )}
    </div>
  );
}
