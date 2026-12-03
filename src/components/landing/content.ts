export type ConstructionStage = {
  key: string;
  label: string;
  budgetShare: number;
  image: string;
  alt: string;
  description: string;
  scope: readonly string[];
  materials: readonly string[];
  checks: readonly string[];
  costDrivers: string;
};

type ConstructionPhase = {
  key: string;
  name: string;
  description: string;
  stages: readonly ConstructionStage[];
};

export const constructionPhases = [
  {
    key: "groundwork",
    name: "Groundwork",
    description: "Set out the plot, prepare the ground and bring the base up to plinth level.",
    stages: [
      {
        key: "site-preparation",
        label: "Site preparation & excavation",
        budgetShare: 3,
        image: "/images/buildspace/stages/site-preparation.webp",
        alt: "Marked house plot with earth trenches and setting-out lines",
        description: "Clear and mark the plot, then excavate to the founding levels shown on the drawings.",
        scope: ["Site clearing, survey marks and excavation","Earth removal, stockpiling and backfill access"],
        materials: ["Stakes and marking line","Excavator or hand tools","Approved backfill"],
        checks: [
          "Confirm plot boundaries, finished levels and known underground services before digging.",
          "Ask the site engineer to confirm the exposed founding surface against the site investigation.",
        ],
        costDrivers: "Soil type, excavation depth, equipment access and the distance to remove spoil.",
      },
      {
        key: "footing-foundation",
        label: "Footing & foundation",
        budgetShare: 9,
        image: "/images/buildspace/foundation.webp",
        alt: "Concrete foundation footings and reinforcing steel in an excavated home site",
        description: "Build the elements that transfer house loads into the ground.",
        scope: ["Plain concrete bed, reinforcement and footing formwork","Foundation concrete, checks and curing"],
        materials: ["Cement concrete","Reinforcement steel","Formwork and cover blocks"],
        checks: [
          "Have the engineer verify sizes, reinforcement and cover against the drawings before the pour.",
          "Record inspections and confirm curing before backfilling.",
        ],
        costDrivers: "Soil bearing conditions, footing design, steel schedule and concrete delivery.",
      },
      {
        key: "plinth-beam-fill",
        label: "Plinth beam & filling",
        budgetShare: 6,
        image: "/images/buildspace/stages/plinth.webp",
        alt: "Concrete plinth beams enclosing compacted fill around an unfinished house footprint",
        description: "Connect the foundation at plinth level and prepare a stable base for the ground floor.",
        scope: ["Plinth beam and damp-proofing where specified","Approved fill, levelling and compaction"],
        materials: ["Concrete and steel","Damp-proof system","Selected fill"],
        checks: [
          "Check the plinth level against the finished floor and exterior ground levels.",
          "Confirm compacted fill and coordinate drain or service sleeves before closing the base.",
        ],
        costDrivers: "Plinth height, fill volume and the specified damp-proofing system.",
      },
    ],
  },
  {
    key: "frame",
    name: "Frame & walls",
    description: "Build the structural frame and the walls that define the rooms.",
    stages: [
      {
        key: "columns-structure",
        label: "Columns & beams",
        budgetShare: 18,
        image: "/images/buildspace/structure.webp",
        alt: "Exposed reinforced-concrete house frame with brick infill",
        description: "Form and cast the vertical columns and beams of the reinforced-concrete frame.",
        scope: ["Column and beam formwork","Reinforcement, concrete placement and curing"],
        materials: ["Steel reinforcement","Concrete","Shuttering and props"],
        checks: [
          "Have the engineer review bar placement, support and cover before concrete placement.",
          "Check alignment and request the concrete inspection or test records specified for the project.",
        ],
        costDrivers: "Number and size of frame members, reinforcement density and formwork labour.",
      },
      {
        key: "slab",
        label: "Floor & roof slabs",
        budgetShare: 12,
        image: "/images/buildspace/stages/slab.webp",
        alt: "Roof slab reinforcement mesh laid over plywood shuttering",
        description: "Build the horizontal slabs that form the floors and roof deck.",
        scope: ["Slab shuttering and reinforcement","Concrete placement, finishing and curing"],
        materials: ["Concrete","Reinforcement mesh or bars","Shuttering and props"],
        checks: [
          "Confirm openings and service sleeves with the structural and services teams before the pour.",
          "Follow the project engineer’s plan for curing and removing supports.",
        ],
        costDrivers: "Span, slab thickness, reinforcement, concrete access and formwork reuse.",
      },
      {
        key: "masonry",
        label: "Brickwork & blockwork",
        budgetShare: 10,
        image: "/images/buildspace/stages/masonry.webp",
        alt: "New red-brick partition wall with a doorway inside a house frame",
        description: "Build external walls and interior partitions around doors, windows and service openings.",
        scope: ["Brick or block laying with mortar","Openings and specified ties or lintels"],
        materials: ["Clay brick or AAC block","Mortar or thin-bed adhesive","Specified ties or lintels"],
        checks: [
          "Check wall alignment, opening sizes and junctions against the drawings.",
          "Confirm planned service routes with the trades before closing or plastering walls.",
        ],
        costDrivers: "Wall area, block type and thickness, openings and handling to upper floors.",
      },
      {
        key: "plastering",
        label: "Internal & external plaster",
        budgetShare: 6,
        image: "/images/buildspace/stages/plastering.webp",
        alt: "Fresh cement plaster next to exposed red brick at a doorway",
        description: "Prepare and level wall surfaces for the final finish.",
        scope: ["Surface preparation and internal plaster","External plaster, edges and curing as specified"],
        materials: ["Cement plaster or ready mix","Sand and water","Mesh at specified junctions"],
        checks: [
          "Confirm concealed services have been inspected before plastering over them.",
          "Check surface flatness, edges and curing with the contractor before painting.",
        ],
        costDrivers: "Total wall area, thickness, surface repairs and scaffold access.",
      },
    ],
  },
  {
    key: "fit-out",
    name: "Services & finishes",
    description: "Plan the fixtures, finishes and external work that make the home ready to use.",
    stages: [
      {
        key: "flooring-tiling",
        label: "Flooring & tiling",
        budgetShare: 8,
        image: "/images/buildspace/stages/flooring-tiling.webp",
        alt: "Kota sandstone tiles and visible spacers at the edge of an unfinished floor",
        description: "Install the finished floors, skirting and wall tiles specified for each room.",
        scope: ["Floor tiles or stone and skirting","Bathroom and kitchen wall tiles where specified"],
        materials: ["Tiles or stone","Adhesive or mortar","Grout and spacers"],
        checks: [
          "Approve tile samples and layout before ordering the full quantity.",
          "Confirm wet-area waterproofing and drainage slopes before the finish is covered.",
        ],
        costDrivers: "Material grade, tile size, cut waste, patterns and substrate preparation.",
      },
      {
        key: "doors-windows",
        label: "Doors & windows",
        budgetShare: 7,
        image: "/images/buildspace/stages/doors-windows.webp",
        alt: "Timber entrance door and dark metal window set into warm masonry",
        description: "Fit the door sets, windows and hardware that secure and weatherproof openings.",
        scope: ["Frames, door shutters, glazing and seals","Hinges, handles, locks and window hardware"],
        materials: ["Timber, aluminium or uPVC","Glass and sealants","Hardware sets"],
        checks: [
          "Measure finished openings before confirming fabrication sizes.",
          "Check operation, latch alignment and perimeter seals at handover.",
        ],
        costDrivers: "Number and size of openings, frame material, glazing and hardware grade.",
      },
      {
        key: "plumbing-sanitary",
        label: "Plumbing & sanitary",
        budgetShare: 5,
        image: "/images/buildspace/stages/plumbing.webp",
        alt: "CPVC plumbing pipes and shutoff fittings on an unfinished brick service wall",
        description: "Install water supply and drainage rough-ins, then fit the sanitary fixtures.",
        scope: ["Supply pipework, fittings and drainage connections","Bathroom fixtures, valves and tank connections"],
        materials: ["Supply and waste pipes","Valves and traps","Sanitary fixtures"],
        checks: [
          "Ask the plumber to pressure-test supply lines and check drainage before covering them.",
          "Check every fixture, shutoff valve and access point at handover.",
        ],
        costDrivers: "Number of wet areas, pipe lengths, fixture selection and tank or pump scope.",
      },
      {
        key: "electrical",
        label: "Electrical installation",
        budgetShare: 5,
        image: "/images/buildspace/stages/electrical.webp",
        alt: "Concealed electrical conduits and switch boxes in an unfinished brick wall",
        description: "Plan the conduit routes, circuits and fittings with the electrician before finishes close the work.",
        scope: ["Conduits, boxes and wiring","Switches, distribution board and protection devices"],
        materials: ["Conduit and copper cable","Switch boxes and accessories","Distribution and protection equipment"],
        checks: [
          "Have the electrician coordinate point locations and conduits with the structural and finishes teams.",
          "Ask the licensed installer for electrical test and earthing records before energising.",
        ],
        costDrivers: "Number of points and circuits, cable lengths, protection devices and fixture scope.",
      },
      {
        key: "painting-finishing",
        label: "Painting & finishing",
        budgetShare: 4,
        image: "/images/buildspace/stages/painting-finishing.webp",
        alt: "Freshly painted ivory room with a paint tray on a protective sheet",
        description: "Prepare plastered surfaces and apply the selected wall and ceiling finish.",
        scope: ["Surface repair, putty and primer where specified","Interior and exterior coats, touch-ups and snagging"],
        materials: ["Filler or putty","Primer","Interior and exterior coatings"],
        checks: [
          "Check that plaster moisture conditions meet the coating specification before painting.",
          "Approve colour samples in daylight and inspect coverage and edges at handover.",
        ],
        costDrivers: "Paint grade, coverage, surface condition, number of coats and access.",
      },
      {
        key: "miscellaneous",
        label: "Waterproofing & external works",
        budgetShare: 7,
        image: "/images/buildspace/stages/miscellaneous.webp",
        alt: "Finished residential terrace with parapet, metal railing and an outlet",
        description: "Allow for smaller exterior items and terrace protection that can be missed in initial quotes.",
        scope: ["Terrace waterproofing and related detailing","Specified railings, gates and parapet work"],
        materials: ["Specified waterproofing system","Railing and gate materials","Sealants and outlets"],
        checks: [
          "Confirm outlet locations, membrane terminations and any specified waterproofing test.",
          "Check railings and gates against the approved details and keep warranty records.",
        ],
        costDrivers: "Terrace area, edge and outlet detail, railing lengths and hardware.",
      },
    ],
  },
] as const satisfies readonly ConstructionPhase[];

export type PhaseKey = (typeof constructionPhases)[number]['key'];
export type StageKey = (typeof constructionPhases)[number]['stages'][number]['key'];
type IndexedStage = ConstructionStage & { key: StageKey };

export const constructionStages = constructionPhases.flatMap<IndexedStage>((phase) => phase.stages);

export const faqs = [
  { q: 'Is BuildSpace free to try?', a: 'Yes. You can use the quick estimator without an account or create a free account to save a detailed estimate.', hiQ: 'क्या BuildSpace मुफ़्त है?', hiA: 'हाँ। झटपट लागत अनुमान बिना खाते के इस्तेमाल कर सकते हैं। विस्तृत अनुमान सहेजने के लिए मुफ़्त खाता बनाएँ।' },
  { q: 'Where does the example rate come from?', a: 'The example input of ₹1,500 per sq ft is a planning scenario for a 1,000 sq ft house. Enter your contractor’s rate to see the budget split for your quote.', hiQ: 'उदाहरण वाली दर कहाँ से आई?', hiA: '₹1,500 प्रति वर्ग फुट की दर 1,000 वर्ग फुट के घर की योजना का उदाहरण है। अपनी बताई गई दर का बँटवारा देखने के लिए ठेकेदार की दर भरें।' },
  { q: 'What costs are included?', a: 'The guide distributes the budget before allowances using BuildSpace’s illustrative stage shares. The project total also includes modelled allowances for tax, contractor margin and contingency. Compare the stage scope and costs against your written quote.', hiQ: 'किन खर्चों को शामिल किया गया है?', hiA: 'गाइड सामग्री और मज़दूरी की लागत का चरणों में उदाहरण के हिसाब से बँटवारा करती है। प्रोजेक्ट के कुल खर्च में अनुमानित कर, ठेकेदार का मुनाफ़ा और आकस्मिक खर्च भी हैं। चरणों की लागत और शामिल काम अपने लिखित कोटेशन से मिलाएँ।' },
  { q: 'Can I share the detailed breakdown?', a: 'Yes. You can export a CSV with the line items, quantities and costs from your project.', hiQ: 'क्या मैं विस्तृत हिसाब साझा कर सकता हूँ?', hiA: 'हाँ। प्रोजेक्ट की खर्च सूची, मात्रा और लागत CSV में डाउनलोड कर सकते हैं।' },
];
