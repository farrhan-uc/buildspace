import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { EstimateResult, ProjectInput, StageResult } from '@/engine';
import { estimateItemName, estimateItemUnit, estimateStageName } from './estimate-language';
import type { Locale } from './i18n';

const palette = { ink: '#253128', muted: '#546052', forest: '#26392d', rust: '#a3432d', paper: '#f4efe4' };
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const numbers = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const pdfFont = 'BuildSpaceSans';

export function createEstimateDocument(project: ProjectInput, estimate: EstimateResult, locale: Locale, date = new Date()): TDocumentDefinitions {
  const l = (en: string, hi: string) => locale === 'hi' ? hi : en;
  const unit = (key: string) => estimateItemUnit(key, locale);
  const money = (value: number) => rupees.format(value);
  const qty = (value: number) => numbers.format(value);
  const title = l('Construction estimate', 'निर्माण लागत अनुमान');
  const dateText = new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    dateStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  }).format(date);
  const building = {
    residential_house: l('Residential house', 'आवासीय मकान'),
    duplex: l('Duplex', 'डुप्लेक्स'),
    villa: l('Villa', 'विला'),
    commercial_shop_cum_house: l('Commercial shop-cum-house', 'दुकान और मकान'),
  }[project.buildingType];
  const quality = {
    Economy: l('Economy', 'किफ़ायती'), Standard: l('Standard', 'मानक'),
    Premium: l('Premium', 'प्रीमियम'), Luxury: l('Luxury', 'लक्ज़री'),
  }[project.qualityTier];
  const labour = {
    labour_only: l('Labour only', 'सिर्फ़ मज़दूरी'), material_labour: l('Material and labour', 'सामग्री और मज़दूरी'),
    owner_material: l('Owner supplied materials', 'मालिक सामग्री देगा'),
  }[project.labourModel];
  const details: [string, string][] = [
    [l('City', 'शहर'), project.city || '-'],
    [l('Rate region', 'दर का क्षेत्र'), project.region || '-'],
    [l('Building type', 'भवन का प्रकार'), building],
    [l('Structure', 'ढाँचा'), project.structureType === 'rcc' ? l('RCC', 'आरसीसी') : l('Load bearing', 'भार उठाने वाली दीवारें')],
    [l('Plot area', 'प्लॉट का क्षेत्रफल'), `${qty(project.plotAreaSqFt)} ${unit('sqft')}`],
    [l('Floors and floor height', 'मंज़िलें और ऊँचाई'), `${qty(project.floors)} / ${qty(project.floorHeight)} ${l('ft', 'फुट')}`],
    [l('Quality tier', 'फिनिशिंग का स्तर'), quality],
    [l('Labour model', 'काम का तरीका'), labour],
    [l('Bedrooms', 'बेडरूम'), qty(project.bedroomCount)],
    [l('Bathrooms', 'बाथरूम'), qty(project.bathroomCount)],
    [l('Kitchens', 'रसोई'), qty(project.kitchenCount)],
    [l('Doors and windows', 'दरवाज़े और खिड़कियाँ'), `${qty(project.doorCount)} / ${qty(project.windowCount)}`],
  ];
  const items = estimate.stages.flatMap(({ items }) => items);
  const materialTotal = items.reduce((sum, item) => sum + item.materialCost, 0);
  const labourTotal = items.reduce((sum, item) => sum + item.labourCost, 0);
  const allowances = estimate.projectTotal - estimate.totalBeforeModifiers;
  const costRows: [string, number][] = [
    [l('Material cost', 'सामग्री का खर्च'), materialTotal],
    [l('Labour cost', 'मज़दूरी का खर्च'), labourTotal],
    [l('Subtotal before allowances', 'अतिरिक्त खर्चों से पहले की लागत'), estimate.totalBeforeModifiers],
    [l('GST, contractor profit and contingency', 'जीएसटी, ठेकेदार का मुनाफ़ा और आकस्मिक खर्च'), allowances],
    [l('Estimated project total', 'कुल अनुमानित लागत'), estimate.projectTotal],
  ];

  function metric(label: string, value: string): TableCell {
    return {
      fillColor: palette.forest,
      margin: [8, 9, 8, 9],
      stack: [
        { text: label, color: '#e8ece4', fontSize: 9, margin: [0, 0, 0, 4] },
        { text: value, color: '#ffffff', fontSize: 15, bold: true },
      ],
    };
  }

  function detailCell([label, value]: [string, string]): TableCell {
    return { margin: [2, 2, 7, 3], stack: [
      { text: label, color: palette.muted, fontSize: 8 },
      { text: value, bold: true, margin: [0, 2, 0, 0] },
    ] };
  }

  function amountCell(amount: number, rate: number, itemUnit: string): TableCell {
    return {
      alignment: 'right',
      stack: [
        { text: money(amount), bold: true },
        { text: `${money(rate)} / ${itemUnit}`, style: 'small' },
      ],
    };
  }

  function stageBlock(stage: StageResult, index: number): Content {
    const headers = [
      l('Work item', 'काम की मद'), l('Quantity', 'मात्रा'), l('Material', 'सामग्री'),
      l('Labour', 'मज़दूरी'), l('Item total', 'मद का कुल खर्च'),
    ].map((text, column): TableCell => ({ text, bold: true, fillColor: palette.paper, alignment: column > 1 ? 'right' : 'left' }));

    const rows = stage.items.map((item): TableCell[] => {
      const itemUnit = unit(item.unit);
      const quantityText: Content[] = [{ text: `${qty(item.quantity)} ${itemUnit}` }];
      if (item.wastagePct > 0) quantityText.push({ text: `${qty(item.wastagePct)}% ${l('wastage', 'बर्बादी')}`, style: 'small' });
      return [
        { text: estimateItemName(item, locale) },
        { stack: quantityText },
        amountCell(item.materialCost, item.materialRate, itemUnit),
        amountCell(item.labourCost, item.labourRate, itemUnit),
        { text: money(item.total), alignment: 'right', bold: true },
      ];
    });
    return {
      unbreakable: true,
      margin: [0, 0, 0, 15],
      stack: [
        { columns: [
          { width: '*', text: `${String(index + 1).padStart(2, '0')}  ${estimateStageName(stage, locale)}`, style: 'stageTitle' },
          { width: 'auto', text: money(stage.subtotal), style: 'stageTitle' },
        ], columnGap: 10 },
        { text: `${l('Estimated range', 'अनुमानित लागत सीमा')}: ${money(stage.range.min)} - ${money(stage.range.max)}`, style: 'small', margin: [0, 2, 0, 5] },
        {
          layout: 'lightHorizontalLines',
          fontSize: 9,
          table: { widths: ['*', 67, 88, 88, 77], headerRows: 1, dontBreakRows: true, keepWithHeaderRows: 1, body: [headers, ...rows] },
        },
      ],
    };
  }

  return {
    info: { title: `${title} | ${project.projectName}`, author: 'BuildSpace' },
    pageSize: 'A4',
    pageMargins: [36, 54, 36, 42],
    defaultStyle: { font: pdfFont, fontSize: 10, color: palette.ink, lineHeight: 1.15 },
    styles: {
      title: { fontSize: 25, bold: true, color: palette.forest },
      projectName: { fontSize: 15, bold: true },
      sectionTitle: { fontSize: 15, bold: true, color: palette.forest, margin: [0, 17, 0, 6] },
      stageTitle: { fontSize: 12, bold: true, color: palette.forest },
      small: { fontSize: 8, color: palette.muted },
    },
    header: {
      margin: [36, 24, 36, 0],
      columns: [{ text: 'BUILDSPACE', bold: true, color: palette.rust, fontSize: 9 }, { text: dateText, alignment: 'right', style: 'small' }],
    },
    footer: (page, pageCount) => ({
      margin: [36, 12, 36, 0],
      columns: [{ text: title, style: 'small' }, { text: `${page} / ${pageCount}`, style: 'small', alignment: 'right' }],
    }),
    content: [
      { text: title, style: 'title' },
      { text: project.projectName, style: 'projectName', margin: [0, 3, 0, 12] },
      {
        layout: 'noBorders',
        table: { widths: ['*', '*', '*'], body: [[
          metric(l('Estimated total', 'कुल अनुमानित लागत'), money(estimate.projectTotal)),
          metric(l('Cost per sq ft', 'प्रति वर्ग फुट लागत'), money(estimate.perSqFt)),
          metric(l('Built-up area', 'निर्मित क्षेत्रफल'), `${qty(project.builtUpAreaSqFt)} ${unit('sqft')}`),
        ]] },
      },
      { text: l('Project details', 'प्रोजेक्ट की जानकारी'), style: 'sectionTitle' },
      {
        layout: 'lightHorizontalLines',
        table: { widths: ['*', '*'], body: Array.from({ length: details.length / 2 }, (_, row) => details.slice(row * 2, row * 2 + 2).map(detailCell)) },
      },
      { text: l('Cost summary', 'लागत का सारांश'), style: 'sectionTitle' },
      {
        layout: 'lightHorizontalLines',
        table: { widths: ['*', 'auto'], body: costRows.map(([label, value], index) => [
          { text: label, bold: index === costRows.length - 1 },
          { text: money(value), alignment: 'right', bold: index === costRows.length - 1 },
        ]) },
      },
      {
        text: `${l('GST', 'जीएसटी')} ${qty(estimate.modifiers.gstPercent)}%  |  ${l('Contractor profit', 'ठेकेदार का मुनाफ़ा')} ${qty(estimate.modifiers.contractorProfitPercent)}%  |  ${l('Contingency', 'आकस्मिक खर्च')} ${qty(estimate.modifiers.contingencyPercent)}%`,
        style: 'small',
        margin: [0, 6, 0, 0],
      },
      { text: l('Stage-by-stage estimate', 'चरणवार लागत अनुमान'), style: 'title', pageBreak: 'before', margin: [0, 0, 0, 13] },
      ...estimate.stages.map(stageBlock),
    ],
  };
}

export async function downloadEstimatePdf(project: ProjectInput, estimate: EstimateResult, locale: Locale) {
  const pdfMake = (await import('pdfmake/build/pdfmake')).default;
  const fontUrl = (name: string) => new URL(`/fonts/estimate/${name}.ttf`, window.location.origin).href;
  pdfMake.addFonts({
    [pdfFont]: { normal: fontUrl('noto-sans-devanagari-regular'), bold: fontUrl('noto-sans-devanagari-bold') },
  });
  const name = project.projectName.normalize().trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').slice(0, 80).replace(/^-+|-+$/g, '');
  await pdfMake.createPdf(createEstimateDocument(project, estimate, locale)).download(`${name || 'project'}-estimate-${locale}.pdf`);
}
