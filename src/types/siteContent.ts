import type { ServiceItem, SupplyCategory } from '../data/marasiData';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface SiteImages {
  logo: string;
  hero: string;
  valvesPumps: string;
  exchangerBearing: string;
  supplies: string;
}

export interface SiteCompany {
  name: LocalizedText;
  shortName: LocalizedText;
  address: LocalizedText;
  district: LocalizedText;
  taxRegistrationNumber: string;
  phone: string;
  email: string;
  activityTitle: LocalizedText;
  activityBody1: LocalizedText;
  activityBody2: LocalizedText;
}

export interface SiteContent {
  company: SiteCompany;
  images: SiteImages;
  services: ServiceItem[];
  supplyCategories: SupplyCategory[];
}

export function isSafeDisplayUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('./') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
