import type { Content, CustomTableLayout, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { EstimateResult, ProjectInput, StageResult } from '@/engine';
import { cpwdBenchmarkUrl, kotaSupplierUrl, rajasthanBuildingRatesUrl } from '@/engine/rates';
import { estimateItemName, estimateItemUnit, estimateStageName } from './estimate-language';
import { getEstimateCostBreakdown } from './estimate-summary';
import { costCategories, expenseCategoryLabel, getStageProgressRows, progressStatusLabel, summarizeStageCategories, type StageProgress } from './project-progress';
import type { Locale } from './i18n';

const palette = {
  ink: '#253128', muted: '#546052', forest: '#26392d', rust: '#a3432d',
  paper: '#f4efe4', line: '#ded8c9', alternate: '#faf8f2', white: '#ffffff',
};
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const numbers = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const pdfFont = 'BuildSpaceSans';
const pageInset = 38;
// Matches the DraftingCompass mark in the site's header.
const logoMark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36">
  <rect width="36" height="36" rx="9" fill="${palette.rust}"/>
  <g transform="translate(7 7) scale(.92)" fill="none" stroke="#fff8e9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="m12.99 6.74 1.93 3.44 M19.136 12a10 10 0 0 1-14.271 0 M21 21l-2.16-3.84 M3 21l8.02-14.26"/>
    <circle cx="12" cy="5" r="2"/>
  </g>
</svg>`;
const ledgerLayout: CustomTableLayout = {
  hLineWidth: () => .5,
  hLineColor: () => palette.line,
  vLineWidth: () => 0,
  paddingLeft: () => 8,
  paddingRight: () => 8,
  paddingTop: () => 5,
  paddingBottom: () => 5,
  fillColor: (row) => row % 2 === 0 ? palette.alternate : palette.white,
};

export function createEstimateDocument(project: ProjectInput, estimate: EstimateResult, locale: Locale, date = new Date(), progress: StageProgress[] = []): TDocumentDefinitions {
  const l = (en: string, hi: string) => locale === 'hi' ? hi : en;
  const unit = (key: string) => estimateItemUnit(key, locale);
  const money = (value: number) => rupees.format(value);
  const qty = (value: number) => numbers.format(value);
  const areaUnit = l('sq ft', 'वर्ग फुट');
  const title = l('Construction estimate', 'निर्माण लागत अनुमान');
  const reportName = project.projectName.trim() || l('Untitled project', 'बिना नाम का प्रोजेक्ट');
  const shortReportName = Array.from(reportName).length > 48 ? `${Array.from(reportName).slice(0, 47).join('')}…` : reportName;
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
  const trackerRows = getStageProgressRows(estimate.stages, progress);
  const categoryTotals = summarizeStageCategories(trackerRows);
  const expenseRows = trackerRows.flatMap(({ row, stage }) => row.expenses.map((expense) => [
    row.title || estimateStageName(stage, locale),
    expense.date || '—',
    expenseCategoryLabel(expense.category, locale),
    { text: expense.amount === null ? '—' : money(expense.amount), alignment: 'right' as const },
    expense.note || '—',
  ]));
  const comparisonLayout = { ...ledgerLayout, paddingLeft: () => 4, paddingRight: () => 4 };
  const details: [string, string][] = [
    [l('City', 'शहर'), project.city || '-'],
    [l('Rate region', 'दर का क्षेत्र'), project.region || '-'],
    [l('Building type', 'भवन का प्रकार'), building],
    [l('Structure', 'ढाँचा'), project.structureType === 'rcc' ? l('RCC', 'आरसीसी') : l('Load bearing', 'भार उठाने वाली दीवारें')],
    [l('Plot area', 'प्लॉट का क्षेत्रफल'), project.plotAreaSqFt ? `${qty(project.plotAreaSqFt)} ${areaUnit}` : '—'],
    [l('Floors and floor height', 'मंज़िलें और ऊँचाई'), `${qty(project.floors)} / ${qty(project.floorHeight)} ${l('ft', 'फुट')}`],
    [l('Quality tier', 'फिनिशिंग का स्तर'), quality],
    [l('Labour model', 'काम का तरीका'), labour],
    [l('Bedrooms', 'बेडरूम'), qty(project.bedroomCount)],
    [l('Bathrooms', 'बाथरूम'), qty(project.bathroomCount)],
    [l('Kitchens', 'रसोई'), qty(project.kitchenCount)],
    [l('Doors and windows', 'दरवाज़े और खिड़कियाँ'), `${qty(project.doorCount)} / ${qty(project.windowCount)}`],
  ];
  const { material, labour: labourCost, direct, allowances } = getEstimateCostBreakdown(estimate);
  const costRows: [string, number][] = [
    [l('Material cost', 'सामग्री का खर्च'), material],
    [l('Labour cost', 'मज़दूरी का खर्च'), labourCost],
    [l('Subtotal before allowances', 'अतिरिक्त खर्चों से पहले की लागत'), direct],
    [estimate.modifiers.gstPercent ? l('GST, contractor profit and contingency', 'जीएसटी, ठेकेदार का मुनाफ़ा और आकस्मिक खर्च')
      : l('Contractor profit and contingency', 'ठेकेदार का मुनाफ़ा और आकस्मिक खर्च'), allowances],
  ];

  function metric(label: string, value: string): TableCell {
    return {
      fillColor: palette.paper,
      margin: [8, 9, 8, 8],
      stack: [
        { text: label, style: 'small', margin: [0, 0, 0, 4] },
        { text: value, color: palette.forest, fontSize: 17, bold: true },
      ],
    };
  }

  function detailCell([label, value]: [string, string]): TableCell {
    return { margin: [2, 5, 7, 4], stack: [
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
      margin: [0, 0, 0, 14],
      stack: [
        { columns: [
          { width: '*', text: [
            { text: `${String(index + 1).padStart(2, '0')}  `, color: palette.rust },
            { text: estimateStageName(stage, locale) },
          ], style: 'stageTitle' },
          { width: 'auto', text: money(stage.subtotal), style: 'stageTitle' },
        ], columnGap: 10 },
        { text: `${l('Estimated range', 'अनुमानित लागत सीमा')}  ${money(stage.range.min)} – ${money(stage.range.max)}`, style: 'small', margin: [0, 2, 0, 5] },
        {
          layout: ledgerLayout,
          fontSize: 9,
          table: { widths: ['*', 59, 82, 82, 74], headerRows: 1, dontBreakRows: true, keepWithHeaderRows: 1, body: [headers, ...rows] },
        },
      ],
    };
  }

  return {
    info: { title: `${title} | ${reportName}`, author: 'BuildSpace' },
    pageSize: 'A4',
    pageMargins: [pageInset, 76, pageInset, 47],
    defaultStyle: { font: pdfFont, fontSize: 10, color: palette.ink, lineHeight: 1.15 },
    styles: {
      title: { fontSize: 23, bold: true, color: palette.forest },
      projectName: { fontSize: 30, color: palette.forest, bold: true, lineHeight: 1.1 },
      sectionTitle: { fontSize: 15, bold: true, color: palette.forest, margin: [0, 19, 0, 7] },
      stageTitle: { fontSize: 12, bold: true, color: palette.forest },
      small: { fontSize: 8, color: palette.muted },
    },
    header: (_page, _count, size) => ({
      margin: [pageInset, 23, pageInset, 0],
      stack: [
        { columns: [
          { width: 31, svg: logoMark, fit: [31, 31] },
          { width: '*', text: 'BuildSpace', margin: [8, 4, 0, 0], bold: true, fontSize: 17, color: palette.forest },
          { width: 'auto', text: dateText, margin: [0, 7, 0, 0], fontSize: 10, color: palette.muted },
        ] },
        { margin: [0, 9, 0, 0], canvas: [{ type: 'line', x1: 0, y1: 0, x2: size.width - pageInset * 2, y2: 0, lineWidth: .6, lineColor: palette.line }] },
      ],
    }),
    footer: (page, pageCount, size) => ({
      margin: [pageInset, 8, pageInset, 0],
      stack: [
        { canvas: [{ type: 'line', x1: 0, y1: 0, x2: size.width - pageInset * 2, y2: 0, lineWidth: .6, lineColor: palette.line }] },
        { margin: [0, 7, 0, 0], columns: [{ text: shortReportName, style: 'small' }, { text: `${page} / ${pageCount}`, style: 'small', alignment: 'right' }] },
      ],
    }),
    content: [
      { text: title, color: palette.rust, bold: true, fontSize: 11, margin: [0, 19, 0, 4] },
      { text: reportName, style: 'projectName', margin: [0, 0, 0, 16] },
      {
        layout: 'noBorders',
        table: { widths: ['*', '*', '*'], body: [[
          metric(l('Estimated total', 'कुल अनुमानित लागत'), money(estimate.projectTotal)),
          metric(l('Cost per sq ft', 'प्रति वर्ग फुट लागत'), money(estimate.perSqFt)),
          metric(l('Built-up area', 'निर्मित क्षेत्रफल'), `${qty(project.builtUpAreaSqFt)} ${areaUnit}`),
        ]] },
      },
      { text: l('Project details', 'प्रोजेक्ट की जानकारी'), style: 'sectionTitle' },
      {
        layout: ledgerLayout,
        table: { widths: ['*', '*'], body: Array.from({ length: details.length / 2 }, (_, row) => details.slice(row * 2, row * 2 + 2).map(detailCell)) },
      },
      { text: l('Basis of estimate', 'अनुमान का आधार'), style: 'sectionTitle' },
      {
        text: project.targetRatePerSqFt
          ? l('The item breakdown is adjusted to the project’s target budget. Unit rates shown are budget allocations. The item-rate estimate below uses the reference rates and your overrides.',
            'मदवार खर्च प्रोजेक्ट के लक्ष्य बजट के अनुसार बाँटा गया है। दिखाई गई इकाई दरें बजट आवंटन हैं। नीचे का मदवार दर अनुमान संदर्भ दरों और आपके बदलावों पर आधारित है।')
          : l('The estimate uses indicative Kota/Rajasthan rates, with any rates edited for this project. Prices can vary by specification, quantity, delivery and site conditions.',
            'अनुमान कोटा/राजस्थान की संदर्भ दरों और इस प्रोजेक्ट में बदली गई दरों पर आधारित है। ग्रेड, मात्रा, ढुलाई और साइट के अनुसार कीमतें बदल सकती हैं।'),
        color: palette.muted,
        margin: [0, 0, 0, 8],
      },
      ...(project.targetRatePerSqFt ? [{
        text: `${l('Item-rate estimate', 'मदवार दर अनुमान')}  ${money(estimate.itemRatePerSqFt)} / ${areaUnit}`,
        bold: true, color: palette.forest,
      }] : []),
      { text: l('Stage-by-stage estimate', 'चरणवार लागत अनुमान'), style: 'title', pageBreak: 'before', margin: [0, 0, 0, 13] },
      ...estimate.stages.map(stageBlock),
      {
        unbreakable: true,
        stack: [
          { text: l('Final cost summary', 'अंतिम लागत सारांश'), style: 'title', margin: [0, 4, 0, 9] },
          {
            layout: ledgerLayout,
            table: { widths: ['*', 'auto'], body: [
              ...costRows.map(([label, value]): TableCell[] => [
                { text: label }, { text: money(value), alignment: 'right', bold: true },
              ]),
              [
                { text: l('Estimated project total', 'कुल अनुमानित लागत'), fillColor: palette.forest, color: palette.white, bold: true, fontSize: 12 },
                { text: money(estimate.projectTotal), fillColor: palette.forest, color: palette.white, bold: true, fontSize: 12, alignment: 'right' },
              ],
            ] },
          },
          {
            text: [
              ...(estimate.modifiers.gstPercent ? [`${l('GST', 'जीएसटी')} ${qty(estimate.modifiers.gstPercent)}%`] : []),
              `${l('Contractor profit', 'ठेकेदार का मुनाफ़ा')} ${qty(estimate.modifiers.contractorProfitPercent)}%`,
              `${l('Contingency', 'आकस्मिक खर्च')} ${qty(estimate.modifiers.contingencyPercent)}%`,
            ].join('  |  '),
            style: 'small', margin: [0, 7, 0, 0],
          },
        ],
      },
      ...(progress.length ? [
        { text: l('Estimate vs Actual', 'अनुमान और वास्तविक लागत'), style: 'title', pageBreak: 'before', margin: [0, 0, 0, 7] },
        { text: l('Direct stage costs before project allowances. Category totals use expense entries. Manually entered stage totals stay in Actual.', 'प्रोजेक्ट के अतिरिक्त खर्च से पहले की चरण लागत। श्रेणी के कुल दर्ज खर्चों पर आधारित हैं। हाथ से भरी चरण लागत वास्तविक लागत में रहती है।'), style: 'small', margin: [0, 0, 0, 7] },
        {
          layout: ledgerLayout,
          table: { headerRows: 1, keepWithHeaderRows: 1, widths: ['*', 110, 114], body: [
            [l('Expense type', 'खर्च का प्रकार'), l('Estimated', 'अनुमानित'), l('Recorded expenses', 'दर्ज खर्च')].map((text) => ({ text, bold: true, fillColor: palette.paper })),
            ...categoryTotals.map(({ category, planned, actual }) => [
              expenseCategoryLabel(category, locale), money(planned), money(actual),
            ]),
          ] },
        },
        { text: l('Stage costs and recorded expenses', 'चरण लागत और दर्ज खर्च'), style: 'sectionTitle' },
        {
          layout: comparisonLayout,
          fontSize: 8,
          table: { headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, widths: ['*', 49, 50, 50, 50, 49, 49, 49], body: [
            [l('Stage', 'चरण'), l('Status', 'स्थिति'), l('Estimated', 'अनुमानित'), l('Actual', 'वास्तविक'), l('Difference', 'अंतर'),
              ...costCategories.map((category) => expenseCategoryLabel(category, locale))].map((text, index) => ({
              text, bold: true, fillColor: palette.paper, alignment: index >= 2 ? 'right' : 'left',
            })),
            ...trackerRows.map(({ row, stage, planned, actual, variance, expenseCategories }) => [
              row.title || estimateStageName(stage, locale), progressStatusLabel(row.status, locale),
              ...[planned, actual, variance, ...costCategories.map((category) => expenseCategories[category])].map((amount) => ({
                text: amount === null ? '—' : money(amount), alignment: 'right' as const,
              })),
            ]),
          ] },
        },
        ...(expenseRows.length ? [
          { text: l('Expense entries', 'दर्ज खर्चों का विवरण'), style: 'sectionTitle' },
          {
            layout: ledgerLayout,
            fontSize: 9,
            table: { headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, widths: [111, 58, 64, 70, '*'], body: [
              [l('Stage', 'चरण'), l('Date', 'तारीख'), l('Expense type', 'खर्च का प्रकार'), l('Amount', 'राशि'), l('Remark', 'टिप्पणी')]
                .map((text) => ({ text, bold: true, fillColor: palette.paper })),
              ...expenseRows,
            ] },
          },
        ] satisfies Content[] : []),
      ] satisfies Content[] : []),
      {
        unbreakable: true,
        margin: [0, 12, 0, 0],
        stack: [
          { text: l('Rate references', 'दर के संदर्भ'), bold: true, fontSize: 9, margin: [0, 0, 0, 3] },
          { style: 'small', text: [
            { text: l('Rajasthan PWD Building BSR 2026', 'राजस्थान पीडब्ल्यूडी भवन दर सूची 2026'), link: rajasthanBuildingRatesUrl, color: palette.rust },
            '  •  ',
            { text: l('Kota supplier price ranges', 'कोटा आपूर्तिकर्ता दरें'), link: kotaSupplierUrl, color: palette.rust },
            '  •  ',
            { text: l('CPWD 2025 area-rate benchmark', 'सीपीडब्ल्यूडी 2025 क्षेत्रफल दर संदर्भ'), link: cpwdBenchmarkUrl, color: palette.rust },
          ] },
        ],
      },
    ],
  };
}

export async function downloadEstimatePdf(project: ProjectInput, estimate: EstimateResult, locale: Locale, progress: StageProgress[] = []) {
  const pdfMake = (await import('pdfmake/build/pdfmake')).default;
  const fontUrl = (name: string) => new URL(`/fonts/estimate/${name}.ttf`, window.location.origin).href;
  pdfMake.addFonts({
    [pdfFont]: { normal: fontUrl('noto-sans-devanagari-regular'), bold: fontUrl('noto-sans-devanagari-bold') },
  });
  const name = project.projectName.normalize().trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').slice(0, 80).replace(/^-+|-+$/g, '');
  await pdfMake.createPdf(createEstimateDocument(project, estimate, locale, new Date(), progress)).download(`${name || 'project'}-estimate-${locale}.pdf`);
}
