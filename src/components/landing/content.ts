export const constructionPhases = [
  {
    key: 'foundation',
    name: 'Foundation',
    range: 'Site prep to plinth',
    image: '/images/buildspace/foundation.webp',
    alt: 'Concrete footings and reinforcing steel set into an excavated Rajasthan home site',
    description: 'Budget for excavation, footings and the work that gets your home up to ground level.',
    stages: [
      { key: 'site-preparation', label: 'Site preparation and excavation' },
      { key: 'footing-foundation', label: 'Footing and foundation' },
      { key: 'plinth-beam-fill', label: 'Plinth beam and filling' },
    ],
  },
  {
    key: 'structure',
    name: 'Structure',
    range: 'Frame to walls',
    image: '/images/buildspace/structure.webp',
    alt: 'Brick infill and an exposed concrete frame on a two-storey residential build',
    description: 'Price the concrete frame, slab and masonry that give the building its shape.',
    stages: [
      { key: 'columns-structure', label: 'Columns and beams' },
      { key: 'slab', label: 'Slab' },
      { key: 'masonry', label: 'Brickwork and blockwork' },
      { key: 'plastering', label: 'Plastering' },
    ],
  },
  {
    key: 'finishes',
    name: 'Finishes',
    range: 'Services to handover',
    image: '/images/buildspace/finishes.webp',
    alt: 'Sunlit finished living room with sandstone, wood joinery and a carved jali screen',
    description: 'Plan for wiring, plumbing, tiles and the finishing details that make the space yours.',
    stages: [
      { key: 'flooring-tiling', label: 'Flooring and tiling' },
      { key: 'doors-windows', label: 'Doors and windows' },
      { key: 'plumbing-sanitary', label: 'Plumbing and sanitary' },
      { key: 'electrical', label: 'Electrical' },
      { key: 'painting-finishing', label: 'Painting and finishing' },
      { key: 'miscellaneous', label: 'Miscellaneous work' },
    ],
  },
];

export const faqs = [
  { q: 'Is BuildSpace free to try?', a: 'Yes. You can use the quick estimator without an account or create a free account to save a detailed estimate.' },
  { q: 'Which local rates does the estimate use?', a: 'The quick estimator uses BuildSpace’s Kota rate defaults. Contractor quotes and material prices vary by location and project, so you can enter your own rates in a full estimate.' },
  { q: 'What costs are included?', a: 'The estimate covers materials and labour across 13 construction stages. The quick estimate also includes allowances for tax, contractor profit and contingency using BuildSpace’s default settings.' },
  { q: 'Can I share the detailed breakdown?', a: 'Yes. You can export a CSV with the line items, quantities and costs from your project.' },
];
