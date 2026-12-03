import type { Locale } from './i18n';
import type { ProviderTrade } from './service-providers';

export const hindiProviderTrades = {
  contractor: 'ठेकेदार',
  plumber: 'प्लंबर',
  electrician: 'इलेक्ट्रीशियन',
  painter: 'पेंटर',
  mason: 'राजमिस्त्री',
  carpenter: 'बढ़ई',
  tiler: 'टाइल लगाने वाले',
  waterproofing: 'वॉटरप्रूफिंग विशेषज्ञ',
  other: 'अन्य निर्माण सेवा',
} satisfies Record<ProviderTrade, string>;

const providerMessages = {
  notFound: { en: 'This listing could not be found.', hi: 'यह लिस्टिंग नहीं मिली।' },
  consent: { en: 'Confirm you have permission to share this business number.', hi: 'पुष्टि करें कि आपको यह व्यावसायिक नंबर साझा करने की अनुमति है।' },
  nameShort: { en: 'Enter a name of at least two characters.', hi: 'कम से कम दो अक्षरों का नाम भरें।' },
  nameLong: { en: 'Keep the name within 100 characters.', hi: 'नाम 100 अक्षरों के अंदर रखें।' },
  trade: { en: 'Choose a trade.', hi: 'सेवा की श्रेणी चुनें।' },
  cityShort: { en: 'Enter a city or service area.', hi: 'शहर या सेवा का क्षेत्र भरें।' },
  cityLong: { en: 'Keep the city or service area within 80 characters.', hi: 'शहर या सेवा का क्षेत्र 80 अक्षरों के अंदर रखें।' },
  phone: { en: 'Enter a valid contact number, including the country code if outside India.', hi: 'सही संपर्क नंबर भरें। भारत से बाहर के नंबर के साथ देश का कोड भी भरें।' },
  description: { en: 'Keep the description within 400 characters.', hi: 'सेवा का विवरण 400 अक्षरों के अंदर रखें।' },
  invalid: { en: 'Check your listing details.', hi: 'अपनी लिस्टिंग की जानकारी जाँचें।' },
  signInSave: { en: 'Sign in again to save this listing.', hi: 'इस लिस्टिंग को सहेजने के लिए फिर से साइन इन करें।' },
  signInUpdate: { en: 'Sign in again to update this listing.', hi: 'इस लिस्टिंग को बदलने के लिए फिर से साइन इन करें।' },
  saveFailed: { en: 'The listing could not be saved. Check your connection and try again.', hi: 'लिस्टिंग सहेजी नहीं जा सकी। कनेक्शन जाँचकर फिर कोशिश करें।' },
  updateFailed: { en: 'The listing could not be updated. Try again.', hi: 'लिस्टिंग अपडेट नहीं हो सकी। फिर कोशिश करें।' },
  updated: { en: 'Listing updated.', hi: 'लिस्टिंग अपडेट हो गई।' },
  publishedToDirectory: { en: 'Listing published to the directory.', hi: 'लिस्टिंग डायरेक्टरी में प्रकाशित हो गई।' },
  published: { en: 'Listing published.', hi: 'लिस्टिंग प्रकाशित हो गई।' },
  hidden: { en: 'Listing hidden.', hi: 'लिस्टिंग छिपा दी गई।' },
  network: { en: 'We could not reach the directory. Please try again.', hi: 'डायरेक्टरी से कनेक्ट नहीं हो पाया। फिर कोशिश करें।' },
} satisfies Record<string, Record<Locale, string>>;

export type ProviderMessage = keyof typeof providerMessages;

export function providerStatusText(code: ProviderMessage, locale: Locale) {
  return providerMessages[code][locale];
}

export function providerIssueCode(message?: string): ProviderMessage {
  return message && Object.hasOwn(providerMessages, message) ? message as ProviderMessage : 'invalid';
}
