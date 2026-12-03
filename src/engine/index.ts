import { defaultRates, rajasthanBuildingRatesUrl, type RateRecord } from './rates';

export type QualityTier = 'Economy' | 'Standard' | 'Premium' | 'Luxury';
export type LabourModel = 'labour_only' | 'material_labour' | 'owner_material';
export type BuildingType = 'residential_house' | 'duplex' | 'villa' | 'commercial_shop_cum_house';
export type StructureType = 'rcc' | 'load_bearing';

export type ProjectInput = {
  projectName: string;
  city: string;
  buildingType: BuildingType;
  plotAreaSqFt: number;
  builtUpAreaSqFt: number;
  targetRatePerSqFt?: number;
  floors: number;
  floorHeight: number;
  groundFloorCoverage: number;
  structureType: StructureType;
  qualityTier: QualityTier;
  labourModel: LabourModel;
  bedroomCount: number;
  bathroomCount: number;
  kitchenCount: number;
  doorCount: number;
  windowCount: number;
  region?: string;
};

export type ProjectSettings = {
  gstPercent: number;
  contractorProfitPercent: number;
  contingencyPercent: number;
  rateVolatility: 'stable' | 'moderate' | 'high';
};

export type LineItem = {
  itemId: string;
  name: string;
  unit: string;
  quantity: number;
  wastagePct: number;
  materialRate: number;
  materialCost: number;
  labourRate: number;
  labourCost: number;
  total: number;
  notes: string;
  rateSource: string;
  lastUpdated: string;
  formula: string;
};

export type StageResult = {
  stageKey: string;
  name: string;
  items: LineItem[];
  subtotal: number;
  percentOfProject: number;
  range: { min: number; expected: number; max: number };
};

export type BillOfMaterials = {
  cementBags: number;
  steelKg: number;
  sandCft: number;
  aggregateCft: number;
  bricksNos: number;
};

export type EstimateResult = {
  projectName: string;
  projectTotal: number;
  totalBeforeModifiers: number;
  perSqFt: number;
  itemRatePerSqFt: number;
  stages: StageResult[];
  bom: BillOfMaterials;
  modifiers: ProjectSettings;
  generatedAt: string;
};

export const defaultProject: ProjectInput = {
  projectName: 'Kota Family House',
  city: 'Kota',
  buildingType: 'residential_house',
  plotAreaSqFt: 1200,
  builtUpAreaSqFt: 1000,
  floors: 1,
  floorHeight: 10,
  groundFloorCoverage: 70,
  structureType: 'rcc',
  qualityTier: 'Standard',
  labourModel: 'material_labour',
  bedroomCount: 2,
  bathroomCount: 2,
  kitchenCount: 1,
  doorCount: 6,
  windowCount: 10,
  region: 'Kota',
};

export const defaultModifiers: ProjectSettings = {
  gstPercent: 5,
  contractorProfitPercent: 10,
  contingencyPercent: 5,
  rateVolatility: 'moderate',
};

const roundCurrency = (value: number) => Math.round(value);

const createLineItem = ({
  itemId,
  name,
  unit,
  quantity,
  wastagePct,
  materialRate,
  labourRate,
  notes,
  rateSource,
  lastUpdated,
  formula,
}: {
  itemId: string;
  name: string;
  unit: string;
  quantity: number;
  wastagePct: number;
  materialRate: number;
  labourRate: number;
  notes: string;
  rateSource: string;
  lastUpdated: string;
  formula: string;
}): LineItem => {
  const materialQty = quantity * (1 + wastagePct / 100);
  const materialCost = roundCurrency(materialQty * materialRate);
  const labourCost = roundCurrency(quantity * labourRate);
  const total = materialCost + labourCost;

  return {
    itemId,
    name,
    unit,
    quantity: Number(quantity.toFixed(2)),
    wastagePct,
    materialRate: Number(materialRate.toFixed(2)),
    materialCost,
    labourRate: Number(labourRate.toFixed(2)),
    labourCost,
    total,
    notes,
    rateSource,
    lastUpdated,
    formula,
  };
};

const getProjectRates = (region: string, overrides: Record<string, number> = {}) => {
  const base = Object.fromEntries(defaultRates.map((rate) => [rate.materialKey, rate]));
  for (const rate of defaultRates) {
    if (rate.region === region) base[rate.materialKey] = rate;
  }
  Object.entries(overrides).forEach(([materialKey, price]) => {
    if (base[materialKey]) {
      base[materialKey] = { ...base[materialKey], price, updatedAt: 'project-override', sourceUrl: 'project-override' };
    }
  });

  return base;
};

const getStageRange = (subtotal: number) => {
  const min = subtotal * 0.92;
  const max = subtotal * 1.15;
  return { min: roundCurrency(min), expected: roundCurrency(subtotal), max: roundCurrency(max) };
};

// Unit allowances checked against Rajasthan PWD BSR 2026 items 4.9, 4.10 and 4.14.
const shuttering = { footing: { material: 8, labour: 9 }, frame: { material: 22, labour: 16 } };
const rebarFixingPerKg = 13;

function concreteMixRate(rates: Record<string, RateRecord>, cementBagsPerCft: number) {
  return rates.cement_opc.price * cementBagsPerCft + rates.sand_river.price * .45 + rates.aggregate_20mm.price * .82;
}

const sitePreparationStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const helperRate = rateMap.helper_labour.price;
  const items = [
    createLineItem({
      itemId: 'site-clearing',
      name: 'Clearing and marking',
      unit: 'sqft',
      quantity: area * 0.9,
      wastagePct: 0,
      materialRate: 0,
      labourRate: helperRate / 180,
      notes: 'Temporary clearing and layout marking before excavation.',
      rateSource: rateMap.helper_labour.sourceUrl,
      lastUpdated: rateMap.helper_labour.updatedAt,
      formula: 'Area × (helper day rate ÷ 180 sq ft/day)',
    }),
    createLineItem({
      itemId: 'site-earthwork',
      name: 'Earthwork and excavation',
      unit: 'cft',
      quantity: area * 1.8,
      wastagePct: 3,
      materialRate: 0,
      labourRate: helperRate / 65,
      notes: 'Manual earthwork and trench excavation; adjust for soft soil and hard rock.',
      rateSource: rateMap.helper_labour.sourceUrl,
      lastUpdated: rateMap.helper_labour.updatedAt,
      formula: 'Excavation volume × (helper day rate ÷ 65 cu ft/day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'site-preparation', name: 'Site preparation and excavation', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const footingStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const steelRate = rateMap.steel_tmt.price;
  const crewRate = rateMap.mason_labour.price + rateMap.helper_labour.price;
  const footingSteelQty = area * 0.36;

  const items = [
    createLineItem({
      itemId: 'footing-pcc',
      name: 'PCC bed',
      unit: 'cft',
      quantity: area * 0.22,
      wastagePct: 5,
      materialRate: concreteMixRate(rateMap, .14),
      labourRate: crewRate / 75,
      notes: 'Lean concrete bed under foundations.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'PCC volume × (mix cost + crew day rate ÷ 75 cu ft/day)',
    }),
    createLineItem({
      itemId: 'footing-rcc',
      name: 'Footing concrete',
      unit: 'cft',
      quantity: area * .62,
      wastagePct: 5,
      materialRate: concreteMixRate(rateMap, .22),
      labourRate: crewRate / 65,
      notes: 'Concrete for footing pads and pedestals. Size and mix vary by soil and structural design.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'Footing concrete volume × (mix cost + crew day rate ÷ 65 cu ft/day)',
    }),
    createLineItem({
      itemId: 'footing-steel',
      name: 'Footing steel',
      unit: 'kg',
      quantity: footingSteelQty,
      wastagePct: 4,
      materialRate: steelRate,
      labourRate: rebarFixingPerKg,
      notes: 'Reinforcement for footing and strap beams.',
      rateSource: rateMap.steel_tmt.sourceUrl,
      lastUpdated: rateMap.steel_tmt.updatedAt,
      formula: '0.36 × builtUpArea × steel_rate × 1.04',
    }),
    createLineItem({
      itemId: 'footing-formwork',
      name: 'Footing formwork',
      unit: 'sqft',
      quantity: area * 0.28,
      wastagePct: 6,
      materialRate: shuttering.footing.material,
      labourRate: shuttering.footing.labour,
      notes: 'Shuttering and centring for footing edges and pads.',
      rateSource: rajasthanBuildingRatesUrl,
      lastUpdated: rateMap.mason_labour.updatedAt,
      formula: 'Form contact area × (shuttering hire + fixing and removal per sq ft)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'footing-foundation', name: 'Footing / foundation', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const plinthStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const sandRate = rateMap.sand_river.price;
  const helperRate = rateMap.helper_labour.price;
  const masonRate = rateMap.mason_labour.price;

  const items = [
    createLineItem({
      itemId: 'plinth-beam',
      name: 'Plinth beam and DPC',
      unit: 'cft',
      quantity: area * 0.18,
      wastagePct: 4,
      materialRate: concreteMixRate(rateMap, .22),
      labourRate: (masonRate + helperRate) / 60,
      notes: 'Concrete and damp-proof course at plinth level.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'Plinth concrete volume × (mix cost + crew day rate ÷ 60 cu ft/day)',
    }),
    createLineItem({
      itemId: 'plinth-filling',
      name: 'Filling and compaction',
      unit: 'cft',
      quantity: area * 1.3,
      wastagePct: 8,
      materialRate: sandRate * .48,
      labourRate: helperRate / 70,
      notes: 'Compacted stone dust and earth fill under slabs.',
      rateSource: rateMap.sand_river.sourceUrl,
      lastUpdated: rateMap.sand_river.updatedAt,
      formula: 'Fill volume × (granular fill allowance + helper day rate ÷ 70 cu ft/day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'plinth-beam-fill', name: 'Plinth beam and plinth filling', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const columnsStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const steelRate = rateMap.steel_tmt.price;
  const masonRate = rateMap.mason_labour.price;
  const helperRate = rateMap.helper_labour.price;

  const items = [
    createLineItem({
      itemId: 'column-concrete',
      name: 'Columns and beams concrete',
      unit: 'cft',
      quantity: area * 0.7,
      wastagePct: 5,
      materialRate: concreteMixRate(rateMap, .23),
      labourRate: (masonRate + helperRate) / 55,
      notes: 'Structural concrete for columns and beams.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'Column and beam volume × (mix cost + crew day rate ÷ 55 cu ft/day)',
    }),
    createLineItem({
      itemId: 'column-steel',
      name: 'Structural steel',
      unit: 'kg',
      quantity: area * 1.1,
      wastagePct: 6,
      materialRate: steelRate,
      labourRate: rebarFixingPerKg,
      notes: 'Main and tie reinforcement for columns, beams and shear walls.',
      rateSource: rateMap.steel_tmt.sourceUrl,
      lastUpdated: rateMap.steel_tmt.updatedAt,
      formula: '1.1 × builtUpArea × steel_rate × 1.06',
    }),
    createLineItem({
      itemId: 'column-formwork', name: 'Column and beam shuttering', unit: 'sqft',
      quantity: area * 1.15, wastagePct: 0,
      materialRate: shuttering.frame.material, labourRate: shuttering.frame.labour,
      notes: 'Shuttering contact area for columns and beams.', rateSource: rajasthanBuildingRatesUrl,
      lastUpdated: rateMap.mason_labour.updatedAt,
      formula: 'Form contact area × (shuttering hire + fixing and removal per sq ft)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'columns-structure', name: 'Columns and structure (RCC)', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const slabStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const steelRate = rateMap.steel_tmt.price;
  const masonRate = rateMap.mason_labour.price;
  const helperRate = rateMap.helper_labour.price;

  const items = [
    createLineItem({
      itemId: 'slab-concrete',
      name: 'Slab concrete',
      unit: 'cft',
      quantity: area * 0.65,
      wastagePct: 5,
      materialRate: concreteMixRate(rateMap, .23),
      labourRate: (masonRate + helperRate) / 65,
      notes: 'Concrete for floor slabs and roof deck.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'Slab concrete volume × (mix cost + crew day rate ÷ 65 cu ft/day)',
    }),
    createLineItem({
      itemId: 'slab-steel',
      name: 'Slab reinforcement',
      unit: 'kg',
      quantity: area * 0.92,
      wastagePct: 6,
      materialRate: steelRate,
      labourRate: rebarFixingPerKg,
      notes: 'Top and bottom reinforcement mesh for slab execution.',
      rateSource: rateMap.steel_tmt.sourceUrl,
      lastUpdated: rateMap.steel_tmt.updatedAt,
      formula: '0.92 × builtUpArea × steel_rate × 1.06',
    }),
    createLineItem({
      itemId: 'slab-formwork', name: 'Slab shuttering and propping', unit: 'sqft',
      quantity: area, wastagePct: 0,
      materialRate: shuttering.frame.material, labourRate: shuttering.frame.labour,
      notes: 'Temporary forms and props for floor and roof slabs.', rateSource: rajasthanBuildingRatesUrl,
      lastUpdated: rateMap.mason_labour.updatedAt,
      formula: 'Form contact area × (shuttering hire + fixing and removal per sq ft)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'slab', name: 'Slab', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const masonryStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const brickRate = rateMap.brick_red.price;
  const mortarRate = rateMap.cement_opc.price * .17 + rateMap.sand_river.price * .95;
  const masonRate = rateMap.mason_labour.price;
  const helperRate = rateMap.helper_labour.price;

  const items = [
    createLineItem({
      itemId: 'masonry-bricks',
      name: 'Brickwork / blockwork',
      unit: 'nos',
      quantity: area * 4.2,
      wastagePct: 5,
      materialRate: brickRate,
      labourRate: (masonRate + helperRate) / 365,
      notes: 'Load-bearing and partition wall masonry using standard Kota brick or AAC mix.',
      rateSource: rateMap.brick_red.sourceUrl,
      lastUpdated: rateMap.brick_red.updatedAt,
      formula: 'Bricks × (brick cost with waste + crew day rate ÷ 365 bricks/day)',
    }),
    createLineItem({
      itemId: 'masonry-mortar',
      name: 'Mortar and joint filling',
      unit: 'cft',
      quantity: area * .28,
      wastagePct: 6,
      materialRate: mortarRate,
      labourRate: 0,
      notes: 'Cement-sand mortar for beds and joints. Mixing and laying labour is included in brickwork.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'Mortar volume × mix cost per cu ft, including waste',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'masonry', name: 'Brickwork / blockwork', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const plasterStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const sandRate = rateMap.sand_river.price;
  const cementRate = rateMap.cement_opc.price;
  const helperRate = rateMap.helper_labour.price;
  const crewRate = rateMap.mason_labour.price + helperRate;

  const plasterRate = cementRate * .009 + sandRate * .043;

  const items = [
    createLineItem({
      itemId: 'plaster-internal',
      name: 'Internal plaster',
      unit: 'sqft',
      quantity: area * 2.3,
      wastagePct: 8,
      materialRate: plasterRate,
      labourRate: crewRate / 100,
      notes: 'Internal wall and ceiling plaster including base coat and finish.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'Wall area × (12 mm mix cost + crew day rate ÷ 100 sq ft/day)',
    }),
    createLineItem({
      itemId: 'plaster-external',
      name: 'External plaster',
      unit: 'sqft',
      quantity: area * 1.5,
      wastagePct: 8,
      materialRate: plasterRate * 1.25,
      labourRate: crewRate / 82,
      notes: 'External wall finish with texture or smooth finish.',
      rateSource: rateMap.cement_opc.sourceUrl,
      lastUpdated: rateMap.cement_opc.updatedAt,
      formula: 'Wall area × (15 mm mix cost + crew day rate ÷ 82 sq ft/day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'plastering', name: 'Plastering', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const flooringStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const tileRate = rateMap.tile_ceramic.price;
  const crewRate = rateMap.mason_labour.price + rateMap.helper_labour.price;

  const items = [
    createLineItem({
      itemId: 'floor-tiles',
      name: 'Floor tiles',
      unit: 'sqft',
      quantity: area * 0.9,
      wastagePct: 6,
      materialRate: tileRate + 8,
      labourRate: crewRate / 50,
      notes: 'Ceramic or vitrified floor tiles with finish and grout.',
      rateSource: rateMap.tile_ceramic.sourceUrl,
      lastUpdated: rateMap.tile_ceramic.updatedAt,
      formula: 'Tile area × (tile and bedding cost + crew day rate ÷ 50 sq ft/day)',
    }),
    createLineItem({
      itemId: 'dado-wall',
      name: 'Dado and skirting',
      unit: 'sqft',
      quantity: area * 0.45,
      wastagePct: 5,
      materialRate: tileRate * .9 + 8,
      labourRate: crewRate / 42,
      notes: 'Bathroom and kitchen vertical tile finish.',
      rateSource: rateMap.tile_ceramic.sourceUrl,
      lastUpdated: rateMap.tile_ceramic.updatedAt,
      formula: 'Tile area × (wall tile and bedding cost + crew day rate ÷ 42 sq ft/day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'flooring-tiling', name: 'Flooring and tiling', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const doorsWindowsStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const doorCount = project.doorCount;
  const windowCount = project.windowCount;
  const carpenterRate = rateMap.carpenter_labour.price;

  const items = [
    createLineItem({
      itemId: 'door-frames',
      name: 'Door frames and shutters',
      unit: 'nos',
      quantity: doorCount,
      wastagePct: 2,
      materialRate: 6900,
      labourRate: carpenterRate,
      notes: 'Main entry and interior doors as per standard quality tier.',
      rateSource: rateMap.carpenter_labour.sourceUrl,
      lastUpdated: rateMap.carpenter_labour.updatedAt,
      formula: 'Door count × (frame, shutter and hardware allowance + one carpenter day)',
    }),
    createLineItem({
      itemId: 'windows',
      name: 'Windows and hardware',
      unit: 'nos',
      quantity: windowCount,
      wastagePct: 3,
      materialRate: 4500,
      labourRate: carpenterRate / 2,
      notes: 'Sliding or casement windows with safety fixtures and handles.',
      rateSource: rateMap.carpenter_labour.sourceUrl,
      lastUpdated: rateMap.carpenter_labour.updatedAt,
      formula: 'Window count × (glazed window and hardware allowance + half a carpenter day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'doors-windows', name: 'Doors and windows', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const plumbingStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const wetRooms = project.bathroomCount + project.kitchenCount;
  const cpvcRate = rateMap.cpvc_pipe.price;
  const fixtureRate = rateMap.sanitary_fixture_set.price;
  const helperRate = rateMap.helper_labour.price;
  const plumberRate = rateMap.plumber_labour.price;

  const items = [
    createLineItem({
      itemId: 'plumbing-pipes',
      name: 'CPVC piping and fittings',
      unit: 'm',
      quantity: project.bathroomCount * 42 + project.kitchenCount * 18,
      wastagePct: 8,
      materialRate: cpvcRate * 1.35,
      labourRate: (plumberRate + helperRate) / 28,
      notes: 'Water supply and drainage piping for bathrooms and kitchen.',
      rateSource: rateMap.cpvc_pipe.sourceUrl,
      lastUpdated: rateMap.cpvc_pipe.updatedAt,
      formula: 'Pipe length × (pipe and fittings cost + crew day rate ÷ 28 m/day)',
    }),
    createLineItem({
      itemId: 'plumbing-fixtures',
      name: 'Bathroom fixtures and water tank',
      unit: 'set',
      quantity: wetRooms,
      wastagePct: 5,
      materialRate: fixtureRate,
      labourRate: plumberRate,
      notes: 'WC, shower, sink and tank connections for sanitary works.',
      rateSource: rateMap.sanitary_fixture_set.sourceUrl,
      lastUpdated: rateMap.sanitary_fixture_set.updatedAt,
      formula: 'Wet rooms × (fixture allowance + one plumber day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'plumbing-sanitary', name: 'Plumbing and sanitary', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const electricalStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const pointCount = project.bedroomCount * 5 + project.bathroomCount * 3 + project.kitchenCount * 6 + project.floors * 8;
  const wireRate = rateMap.wiring_copper.price;
  const conduitRate = rateMap.conduit_pvc.price;
  const electricianRate = rateMap.electrician_labour.price;

  const items = [
    createLineItem({
      itemId: 'electrical-wiring',
      name: 'Concealed copper wiring',
      unit: 'm',
      quantity: pointCount * 12,
      wastagePct: 7,
      materialRate: wireRate + conduitRate,
      labourRate: electricianRate / 60,
      notes: 'Power and lighting cabling via conduits to all points.',
      rateSource: rateMap.wiring_copper.sourceUrl,
      lastUpdated: rateMap.wiring_copper.updatedAt,
      formula: 'Cable length × (wire and conduit cost + electrician day rate ÷ 60 m/day)',
    }),
    createLineItem({
      itemId: 'electrical-switchgear',
      name: 'Switches, MCB and DB',
      unit: 'nos',
      quantity: pointCount,
      wastagePct: 5,
      materialRate: 420,
      labourRate: electricianRate / 8,
      notes: 'Switchboards, breakers and distribution board set.',
      rateSource: '',
      lastUpdated: rateMap.electrician_labour.updatedAt,
      formula: 'Points × (switchgear allowance per point + electrician day rate ÷ 8 points/day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'electrical', name: 'Electrical', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const paintingStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const paintRate = rateMap.paint_interior.price;
  const exteriorPaintRate = rateMap.paint_exterior.price;
  const painterRate = rateMap.painter_labour.price;

  const items = [
    createLineItem({
      itemId: 'painting-putty',
      name: 'Putty and primer',
      unit: 'sqft',
      quantity: area * 2.1,
      wastagePct: 8,
      materialRate: 8,
      labourRate: painterRate / 85,
      notes: 'Wall preparation with putty and primer for finish coats.',
      rateSource: rajasthanBuildingRatesUrl,
      lastUpdated: rateMap.painter_labour.updatedAt,
      formula: 'Surface area × (putty and primer allowance + painter day rate ÷ 85 sq ft/day)',
    }),
    createLineItem({
      itemId: 'painting-finish',
      name: 'Interior paint',
      unit: 'litre',
      quantity: area * .035,
      wastagePct: 8,
      materialRate: paintRate,
      labourRate: painterRate / 2.6,
      notes: 'Interior topcoats on prepared surfaces.',
      rateSource: rateMap.paint_interior.sourceUrl,
      lastUpdated: rateMap.paint_interior.updatedAt,
      formula: 'Paint volume × (paint rate with waste + painter day rate ÷ 2.6 L/day)',
    }),
    createLineItem({
      itemId: 'painting-exterior', name: 'Exterior paint', unit: 'litre',
      quantity: area * .022, wastagePct: 8,
      materialRate: exteriorPaintRate, labourRate: painterRate / 2,
      notes: 'Exterior topcoats on prepared surfaces.', rateSource: rateMap.paint_exterior.sourceUrl,
      lastUpdated: rateMap.paint_exterior.updatedAt,
      formula: 'Paint volume × (paint rate with waste + painter day rate ÷ 2 L/day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'painting-finishing', name: 'Painting and finishing', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

const miscellaneousStage = (project: ProjectInput, rateMap: Record<string, RateRecord>): StageResult => {
  const area = project.builtUpAreaSqFt;
  const helperRate = rateMap.helper_labour.price;

  const items = [
    createLineItem({
      itemId: 'misc-railings',
      name: 'Railing, gate and parapet',
      unit: 'nos',
      quantity: 1,
      wastagePct: 0,
      materialRate: 18000,
      labourRate: (rateMap.mason_labour.price + helperRate) * 2,
      notes: 'Boundary and terrace finishing extras.',
      rateSource: rateMap.helper_labour.sourceUrl,
      lastUpdated: rateMap.helper_labour.updatedAt,
      formula: 'Material allowance + two crew days',
    }),
    createLineItem({
      itemId: 'misc-waterproof',
      name: 'Terrace waterproofing',
      unit: 'sqft',
      quantity: area * 0.38,
      wastagePct: 8,
      materialRate: 45,
      labourRate: (rateMap.mason_labour.price + helperRate) / 60,
      notes: 'Waterproofing layer for terrace and wet areas.',
      rateSource: rateMap.helper_labour.sourceUrl,
      lastUpdated: rateMap.helper_labour.updatedAt,
      formula: 'Treatment area × (waterproofing material cost + crew day rate ÷ 60 sq ft/day)',
    }),
  ];

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  return { stageKey: 'miscellaneous', name: 'Miscellaneous', items, subtotal, percentOfProject: 0, range: getStageRange(subtotal) };
};

export const stageFactories = [
  sitePreparationStage,
  footingStage,
  plinthStage,
  columnsStage,
  slabStage,
  masonryStage,
  plasterStage,
  flooringStage,
  doorsWindowsStage,
  plumbingStage,
  electricalStage,
  paintingStage,
  miscellaneousStage,
];

export const getBillOfMaterials = (project: ProjectInput): BillOfMaterials => {
  const area = project.builtUpAreaSqFt;
  return {
    cementBags: Math.round(area * 0.42),
    steelKg: Math.round(area * 2.4),
    sandCft: Math.round(area * 2.8),
    aggregateCft: Math.round(area * 2.15),
    bricksNos: Math.round(area * 4.8),
  };
};

export const buildEstimate = (
  input: Partial<ProjectInput> = {},
  overrides: Record<string, number> = {},
  modifiers: Partial<ProjectSettings> = {},
): EstimateResult => {
  const project = { ...defaultProject, ...input };
  const settings = { ...defaultModifiers, ...modifiers };
  const region = project.region ?? 'Kota';
  const rateMap = getProjectRates(region, overrides);

  const stages = stageFactories.map((stageFactory) => stageFactory(project, rateMap));
  const totalBeforeModifiers = stages.reduce((sum, stage) => sum + stage.subtotal, 0);
  const baseTotal = totalBeforeModifiers *
    (1 + settings.gstPercent / 100 + settings.contractorProfitPercent / 100 + settings.contingencyPercent / 100);
  const targetTotal = project.builtUpAreaSqFt * (project.targetRatePerSqFt ?? 0);
  const hasTarget = Number.isFinite(targetTotal) && targetTotal > 0 && baseTotal > 0;
  const factor = hasTarget ? targetTotal / baseTotal : 1;
  const projectTotal = roundCurrency(hasTarget ? targetTotal : baseTotal);

  const stagesWithPercent = stages.map((stage) => ({
    ...stage,
    ...(hasTarget && {
      subtotal: stage.subtotal * factor,
      range: {
        min: stage.range.min * factor,
        expected: stage.range.expected * factor,
        max: stage.range.max * factor,
      },
      items: stage.items.map((item) => ({
        ...item,
        materialRate: item.materialRate * factor,
        labourRate: item.labourRate * factor,
        materialCost: item.materialCost * factor,
        labourCost: item.labourCost * factor,
        total: item.total * factor,
      })),
    }),
    percentOfProject: totalBeforeModifiers === 0 ? 0 : Number(((stage.subtotal / totalBeforeModifiers) * 100).toFixed(2)),
  }));

  return {
    projectName: project.projectName,
    projectTotal,
    totalBeforeModifiers: roundCurrency(totalBeforeModifiers * factor),
    perSqFt: Math.round(projectTotal / Math.max(project.builtUpAreaSqFt, 1)),
    itemRatePerSqFt: Math.round(baseTotal / Math.max(project.builtUpAreaSqFt, 1)),
    stages: stagesWithPercent,
    bom: getBillOfMaterials(project),
    modifiers: settings,
    generatedAt: new Date().toISOString(),
  };
};

export default buildEstimate;
