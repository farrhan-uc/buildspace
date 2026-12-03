export const providerTrades = {
  contractor: 'Contractor',
  plumber: 'Plumber',
  electrician: 'Electrician',
  painter: 'Painter',
  mason: 'Mason',
  carpenter: 'Carpenter',
  tiler: 'Tiler',
  waterproofing: 'Waterproofing specialist',
  other: 'Other building service',
} as const;

export type ProviderTrade = keyof typeof providerTrades;

export type ServiceProvider = {
  id: string;
  owner_id: string;
  name: string;
  trade: ProviderTrade;
  city: string;
  phone: string;
  description: string;
  is_listed: boolean;
};

export const isProviderId = (value: string) => /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);

export function getProviderTrade(value: string | null | undefined): ProviderTrade | undefined {
  return value && Object.hasOwn(providerTrades, value) ? value as ProviderTrade : undefined;
}

export function normalizeProviderPhone(value: string) {
  const phone = value.trim().replace(/[\s()-]/g, '');
  if (/^0?[6-9]\d{9}$/.test(phone)) return `+91${phone.slice(-10)}`;
  if (/^91[6-9]\d{9}$/.test(phone)) return `+${phone}`;
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : undefined;
}

export function providerSearchPattern(value: string) {
  return `%${value.replace(/[\\%_]/g, '\\$&')}%`;
}
