// The keys follow the estimator's stageFactories order.
export const stageGuide: Record<string, [string, string]> = {
  'site-preparation': ['Allows for marking the site and moving soil. Access, ground conditions and disposal can change the quote.', 'जगह की निशानदेही और मिट्टी हटाने का खर्च। रास्ते, ज़मीन और मिट्टी ले जाने की दूरी से कीमत बदल सकती है।'],
  'footing-foundation': ['Covers the concrete bed, footing steel and formwork. Confirm quantities against the foundation drawings.', 'नींव के नीचे कंक्रीट, सरिया और शटरिंग का खर्च। मात्रा नींव के नक्शे से मिलाएँ।'],
  'plinth-beam-fill': ['Includes the plinth beam, damp-proof course and compacted fill below the floor.', 'फर्श के नीचे प्लिंथ बीम, नमी रोकने की परत और भराई शामिल हैं।'],
  'columns-structure': ['Allows for concrete and steel in columns and beams. The engineer’s drawings determine their sizes.', 'खंभों और बीम के कंक्रीट और सरिये का अनुमान। इनके आकार इंजीनियर के नक्शे से तय होते हैं।'],
  slab: ['Covers slab concrete and reinforcement. Compare the allowance with the floor and roof drawings.', 'स्लैब में कंक्रीट और सरिये का खर्च। मात्रा फर्श और छत के नक्शों से मिलाएँ।'],
  masonry: ['Includes wall units and mortar. Wall lengths, openings and the chosen brick or block affect quantities.', 'दीवारों की ईंट या ब्लॉक और गारा। लंबाई, दरवाज़े और खिड़कियाँ मात्रा बदलते हैं।'],
  plastering: ['Allows for plaster on inside and outside wall faces. Check the surface areas included in the quote.', 'अंदर और बाहर की दीवारों का प्लास्टर। कोटेशन में शामिल सतह का क्षेत्रफल जाँचें।'],
  'flooring-tiling': ['Includes floor tiles, wall tiles and skirting. Compare finish choices room by room.', 'फर्श और दीवार की टाइलें और स्कर्टिंग। हर कमरे के लिए चुनी गई फिनिश मिलाएँ।'],
  'doors-windows': ['Covers doors, frames, windows and hardware. Check the opening counts against the schedule.', 'दरवाज़े, चौखट, खिड़कियाँ और फिटिंग। इनकी संख्या नक्शे की सूची से मिलाएँ।'],
  'plumbing-sanitary': ['Allows for water pipes, fittings, bathroom fixtures and a tank. Confirm the fixture list with your plumber.', 'पानी के पाइप, फिटिंग, बाथरूम के सामान और टंकी का खर्च। सूची प्लंबर से मिलाएँ।'],
  electrical: ['Includes concealed wiring, switches and the distribution board. Confirm the point schedule with your electrical professional.', 'छिपी वायरिंग, स्विच और वितरण बोर्ड का खर्च। पॉइंट की सूची बिजली के विशेषज्ञ से मिलाएँ।'],
  'painting-finishing': ['Includes surface preparation, primer and paint. Surface condition and the finish selected affect the quote.', 'सतह की तैयारी, प्राइमर और पेंट। दीवार की हालत और चुनी गई फिनिश से खर्च बदलता है।'],
  miscellaneous: ['Groups railings, the gate, parapet and terrace waterproofing. Check each allowance separately when comparing bids.', 'रेलिंग, गेट, छत की मुंडेर और वॉटरप्रूफिंग। कोटेशन मिलाते समय हर मद अलग से देखें।'],
};
