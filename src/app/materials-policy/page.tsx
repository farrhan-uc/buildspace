'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import '../home.css';

export default function MaterialsPolicyPage() {
  const { l } = useLanguage();

  return (
    <main className="buildspace-home py-10 sm:py-16">
      <div className="home-container max-w-3xl">
        <Link href="/suppliers" className="home-text-link"><ArrowLeft size={17} aria-hidden="true" />{l('Back to Materials', 'सामग्री पर लौटें')}</Link>
        <h1 className="mb-6 mt-4 text-4xl sm:text-5xl">{l('Materials search and privacy', 'सामग्री की खोज और गोपनीयता')}</h1>
        <div className="space-y-6">
          <section className="space-y-2">
            <h2 className="text-2xl">{l('How location is used', 'लोकेशन का इस्तेमाल')}</h2>
            <p>{l('You can enter an Indian city, locality or PIN code. The browser asks for permission when you select Use my location. BuildSpace rounds device coordinates to about one kilometre before sending them to the server to find listings in that area. Materials searches aren’t saved to your BuildSpace account.', 'आप भारत का शहर, इलाका या पिन कोड दर्ज कर सकते हैं। मेरी लोकेशन इस्तेमाल करें चुनने पर ब्राउज़र अनुमति माँगता है। उस इलाके की लिस्टिंग खोजने के लिए बिल्डस्पेस लोकेशन को लगभग एक किलोमीटर तक राउंड करके सर्वर को भेजता है। सामग्री की खोज आपके बिल्डस्पेस खाते में सहेजी नहीं जाती।')}</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-2xl">{l('Listing sources and terms', 'लिस्टिंग के स्रोत और शर्तें')}</h2>
            <p>{l('Suppliers may come from Google Maps, OpenStreetMap or published business listings. The source is shown with the results. Availability, ratings and contact details depend on the source.', 'सप्लायर Google Maps, OpenStreetMap या व्यवसाय की प्रकाशित लिस्टिंग से आ सकते हैं। परिणामों के साथ स्रोत दिखता है। उपलब्धता, रेटिंग और संपर्क की जानकारी स्रोत पर निर्भर करती है।')}</p>
            <p>{l('Google Maps content is subject to the Google Maps terms. Google describes how it handles data in its privacy policy.', 'Google Maps की सामग्री पर Google Maps की शर्तें लागू होती हैं। Google अपनी गोपनीयता नीति में बताता है कि वह डेटा का इस्तेमाल कैसे करता है।')}</p>
            <ul className="flex flex-wrap gap-x-5">
              <li><a className="home-text-link" href="https://www.google.com/intl/en_us/help/terms_maps/">{l('Google Maps terms', 'Google Maps की शर्तें')}</a></li>
              <li><a className="home-text-link" href="https://policies.google.com/privacy">{l('Google Privacy Policy', 'Google की गोपनीयता नीति')}</a></li>
              <li><a className="home-text-link" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
