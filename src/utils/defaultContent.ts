import {
  ASSETS,
  COMPANY_INFO,
  SERVICES,
  SUPPLY_CATEGORIES,
  UI_COPY,
} from '../data/marasiData';
import type { SiteContent } from '../types/siteContent';

export function getDefaultSiteContent(): SiteContent {
  return {
    company: {
      name: { ...COMPANY_INFO.name },
      shortName: { ...COMPANY_INFO.shortName },
      address: { ...COMPANY_INFO.address },
      district: { ...COMPANY_INFO.district },
      taxRegistrationNumber: COMPANY_INFO.taxRegistrationNumber,
      phone: '',
      email: '',
      activityTitle: { ...UI_COPY.activity.title },
      activityBody1: { ...UI_COPY.activity.body1 },
      activityBody2: { ...UI_COPY.activity.body2 },
    },
    images: {
      logo: ASSETS.logo,
      hero: ASSETS.hero,
      valvesPumps: ASSETS.valvesPumps,
      exchangerBearing: ASSETS.exchangerBearing,
      supplies: ASSETS.supplies,
    },
    services: SERVICES.map((s) => ({
      id: s.id,
      index: s.index,
      category: s.category,
      technicalLabel: s.technicalLabel,
      title: { ...s.title },
      description: { ...s.description },
      highlights: {
        ar: [...s.highlights.ar],
        en: [...s.highlights.en],
      },
    })),
    supplyCategories: SUPPLY_CATEGORIES.map((c) => ({
      id: c.id,
      index: c.index,
      title: { ...c.title },
      subtitle: { ...c.subtitle },
      items: c.items.map((item) => ({
        name: { ...item.name },
        detail: { ...item.detail },
      })),
    })),
  };
}

export function cloneSiteContent(content: SiteContent): SiteContent {
  return JSON.parse(JSON.stringify(content)) as SiteContent;
}
