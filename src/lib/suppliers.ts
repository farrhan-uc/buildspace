export const supplierCategories = [
  { key: 'all', label: 'All materials' },
  { key: 'cement', label: 'Cement' },
  { key: 'steel', label: 'Steel' },
  { key: 'bricks-blocks', label: 'Bricks & blocks' },
  { key: 'sand', label: 'Sand' },
  { key: 'aggregate', label: 'Aggregates & RMC' },
  { key: 'tiles', label: 'Tiles & flooring' },
  { key: 'sanitary', label: 'Sanitaryware' },
  { key: 'plumbing', label: 'Plumbing' },
  { key: 'electrical', label: 'Electrical' },
  { key: 'paints-finishes', label: 'Paints & finishes' },
  { key: 'timber', label: 'Timber' },
  { key: 'doors-windows', label: 'Doors & windows' },
  { key: 'roofing', label: 'Roofing' },
  { key: 'glass', label: 'Glass' },
  { key: 'hardware', label: 'Hardware' },
  { key: 'waterproofing', label: 'Waterproofing' },
  { key: 'insulation', label: 'Insulation' },
  { key: 'construction-chemicals', label: 'Construction chemicals' },
  { key: 'tools-equipment', label: 'Tools & equipment' },
] as const;

export type SupplierCategory = (typeof supplierCategories)[number]['key'];
export type SupplierSort = 'distance' | 'verified' | 'rating';

export type Supplier = {
  id: string;
  name: string;
  category: string[];
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  city: string | null;
  district: string | null;
  postalCode: string | null;
  website: string | null;
  description: string | null;
  verified: boolean;
  coordinates: { lat: number; lng: number } | null;
  distanceKm: number | null;
  rating: number | null;
  ratingCount: number;
};

export type SupplierSearchResponse = {
  suppliers: Supplier[];
  total: number;
  page: number;
  pageSize: number;
};

export const supplierPageSize = 20;
