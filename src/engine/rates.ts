export const defaultTargetRatePerSqFt = 1500;

export const newProjectRateOverrides = {
  cement_opc: 320,
  steel_tmt: 63,
  sand_river: 55,
  aggregate_20mm: 25,
  brick_red: 5.5,
  tile_ceramic: 50,
  paint_interior: 210,
};

export const rajasthanBuildingRatesUrl = 'https://rsesa.org/wp-content/uploads/2026/04/PWD-INTEGRATED-BUILDING-BSR-2026.pdf';
export const kotaSupplierUrl = 'https://bharatmaterial.com/locations/kota';
export const cpwdBenchmarkUrl = 'https://cpwd.gov.in/Publication/PLINTH_AREA_RATES_2025.pdf#page=13';
const orientbellUrl = 'https://www.orientbell.com/tiles/floor-tiles';
const asianPaintsUrl = 'https://www.asianpaints.com/product/tractor.tractor-emulsion.html';

export type RateRecord = {
  materialKey: string;
  region: string;
  unit: string;
  price: number;
  sourceUrl: string;
  updatedAt: string;
  needsVerification: boolean;
};

function kotaRate(materialKey: string, unit: string, price: number, sourceUrl = rajasthanBuildingRatesUrl): RateRecord {
  return { materialKey, region: 'Kota', unit, price, sourceUrl, updatedAt: '2026-12-04', needsVerification: true };
}

// Indicative inputs for a small residential job, reviewed against the sources above.
// Sand and aggregates use bulk densities of about 1.6 t/m³ to compare tonne and cubic-foot prices.
export const defaultRates: RateRecord[] = [
  kotaRate('cement_opc', 'bag', 420, kotaSupplierUrl),
  kotaRate('steel_tmt', 'kg', 63, kotaSupplierUrl),
  kotaRate('sand_river', 'cft', 78, kotaSupplierUrl),
  kotaRate('aggregate_20mm', 'cft', 60, kotaSupplierUrl),
  kotaRate('aggregate_10mm', 'cft', 65, kotaSupplierUrl),
  kotaRate('brick_red', 'nos', 8, kotaSupplierUrl),
  kotaRate('block_aac', 'nos', 65, kotaSupplierUrl),
  kotaRate('tile_ceramic', 'sqft', 65, orientbellUrl),
  kotaRate('paint_interior', 'litre', 215, asianPaintsUrl),
  kotaRate('paint_exterior', 'litre', 250, 'https://www.asianpaints.com/paint-products/exterior-wall-paints/ace-exterior-emulsion.html'),
  kotaRate('cpvc_pipe', 'm', 105),
  kotaRate('wiring_copper', 'm', 52, ''),
  kotaRate('conduit_pvc', 'm', 40, ''),
  kotaRate('sanitary_fixture_set', 'set', 9000),
  kotaRate('mason_labour', 'day', 763),
  kotaRate('helper_labour', 'day', 593),
  kotaRate('carpenter_labour', 'day', 1017),
  kotaRate('plumber_labour', 'day', 1200),
  kotaRate('painter_labour', 'day', 678),
  kotaRate('electrician_labour', 'day', 1100, ''),
];

export const getRate = (materialKey: string, region = 'Kota', rates: RateRecord[] = defaultRates): RateRecord => {
  const record = rates.find((rate) => rate.materialKey === materialKey && rate.region === region);
  if (!record) {
    throw new Error(`Missing rate for ${materialKey} in region ${region}`);
  }
  return record;
};

export const getRateMap = (rates: RateRecord[] = defaultRates): Record<string, RateRecord> =>
  Object.fromEntries(rates.map((rate) => [rate.materialKey, rate]));
