import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { supplierCategories, supplierPageSize } from '@/lib/suppliers';

const categorySchema = z.string().refine(
  (value) => supplierCategories.some(({ key }) => key === value),
  'Choose a supported material category.',
);
const contactSchema = z.string().trim().max(32).optional().default('').refine((value) => {
  if (!value) return true;
  const digits = value.replace(/\D/g, '');
  return /^[+()\d.\-\s]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
}, 'Enter a valid business phone number.');
const searchSchema = z.object({
  category: categorySchema.default('all'),
  query: z.string().trim().max(120).default(''),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().min(1).max(250).default(25),
  sort: z.enum(['distance', 'verified', 'rating']).default('distance'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  verifiedOnly: z.enum(['true', 'false']).default('false'),
}).refine(({ lat, lng }) => (lat === undefined) === (lng === undefined), {
  message: 'Latitude and longitude must be provided together.',
});

const submissionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: categorySchema.refine((value) => value !== 'all', 'Choose a material category.'),
  address: z.string().trim().min(3).max(240),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().max(100).optional().default(''),
  postalCode: z.string().trim().max(16).optional().default(''),
  phone: contactSchema,
  whatsapp: contactSchema,
  website: z.string().trim().max(2048).optional().default('').refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
    } catch {
      return false;
    }
  }, 'Enter an HTTP or HTTPS website URL.'),
  description: z.string().trim().max(500).optional().default(''),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
}).refine(({ lat, lng }) => (lat === undefined) === (lng === undefined), {
  message: 'Latitude and longitude must be provided together.',
});

const privateJson = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

type SupplierSearchRow = {
  id: string;
  name: string;
  category: string[] | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  city: string | null;
  district: string | null;
  postal_code: string | null;
  website: string | null;
  description: string | null;
  verified: boolean;
  lat: number | null;
  lng: number | null;
  distance_km: number | string | null;
  rating_average: number | string | null;
  rating_count: number | string | null;
  total_count: number | string;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = searchSchema.safeParse({
    category: searchParams.get('category') ?? 'all',
    query: searchParams.get('query') ?? '',
    lat: searchParams.has('lat') ? searchParams.get('lat') : undefined,
    lng: searchParams.has('lng') ? searchParams.get('lng') : undefined,
    radius: searchParams.get('radius') ?? 25,
    sort: searchParams.get('sort') ?? 'distance',
    page: searchParams.get('page') ?? 1,
    verifiedOnly: searchParams.get('verifiedOnly') ?? 'false',
  });

  if (!parsed.success) {
    return privateJson({ error: 'Invalid supplier search filters.' }, 400);
  }

  const filters = parsed.data;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
    return privateJson({ error: 'Supplier search is not configured. Connect this app to Supabase first.' }, 503);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('search_suppliers', {
    p_category: filters.category === 'all' ? null : filters.category,
    p_query: filters.query || null,
    p_lat: filters.lat ?? null,
    p_lng: filters.lng ?? null,
    p_radius_km: filters.lat === undefined ? null : filters.radius,
    p_page: filters.page,
    p_page_size: supplierPageSize,
    p_sort: filters.sort,
    p_verified_only: filters.verifiedOnly === 'true',
  });

  if (error) {
    return privateJson({ error: 'Supplier search is unavailable. Apply the supplier discovery database migration and try again.' }, 503);
  }

  const rows = (data ?? []) as SupplierSearchRow[];
  const suppliers = rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category ?? [],
    phone: row.phone,
    whatsapp: row.whatsapp,
    address: row.address,
    city: row.city,
    district: row.district,
    postalCode: row.postal_code,
    website: row.website,
    description: row.description,
    verified: row.verified,
    coordinates: row.lat !== null && row.lng !== null ? { lat: row.lat, lng: row.lng } : null,
    distanceKm: row.distance_km === null ? null : Number(row.distance_km),
    rating: row.rating_average === null ? null : Number(row.rating_average),
    ratingCount: Number(row.rating_count ?? 0),
  }));

  return privateJson({
    suppliers,
    total: Number(rows[0]?.total_count ?? 0),
    page: filters.page,
    pageSize: supplierPageSize,
  });
}

export async function POST(request: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
    return privateJson({ error: 'Supplier submissions are not configured. Connect this app to Supabase first.' }, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return privateJson({ error: 'Enter valid supplier details.' }, 400);
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return privateJson({ error: 'Check the supplier details and try again.', details: parsed.error.flatten().fieldErrors }, 400);
  }

  const supplier = parsed.data;
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return privateJson({ error: 'Sign in before submitting a supplier.' }, 401);

  const phone = supplier.phone || null;
  const whatsapp = supplier.whatsapp || null;
  const profileName = typeof user.user_metadata?.name === 'string'
    ? user.user_metadata.name.slice(0, 120)
    : undefined;
  const { error: profileError } = await supabase.from('profiles').upsert({
    id: user.id,
    ...(profileName !== undefined ? { name: profileName } : {}),
  }, { onConflict: 'id' });
  if (profileError) return privateJson({ error: 'Could not prepare your supplier submission. Please try again.' }, 503);

  const { data: supplierId, error: insertError } = await supabase.rpc('submit_supplier', {
    p_name: supplier.name,
    p_category: supplier.category,
    p_address: supplier.address,
    p_city: supplier.city,
    p_district: supplier.district || null,
    p_postal_code: supplier.postalCode || null,
    p_phone: phone,
    p_whatsapp: whatsapp,
    p_website: supplier.website || null,
    p_description: supplier.description || null,
    p_lat: supplier.lat ?? null,
    p_lng: supplier.lng ?? null,
  });

  if (insertError) return privateJson({ error: 'Supplier submission could not be saved. Please try again.' }, 503);
  if (!supplierId) return privateJson({ error: 'A supplier with these details is already listed or awaiting review.' }, 409);
  return privateJson({ id: supplierId, status: 'pending' }, 201);
}
