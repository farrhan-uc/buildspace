'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { isSavedProjectPath } from '@/lib/project-path';
import { useLanguage } from './language-provider';
import { translations } from '@/lib/i18n';

const titles: Readonly<Record<string, readonly [string, string]>> = {
  '/': ['BuildSpace — House cost estimator for Indian builders', 'BuildSpace — घर बनाने की लागत का अनुमान'],
  '/dashboard': [`${translations.en.dashboard} | BuildSpace`, `${translations.hi.dashboard} | BuildSpace`],
  '/stages': ['13 Stages | BuildSpace', 'निर्माण के 13 चरण | BuildSpace'],
  '/service-providers': ['Service Providers | BuildSpace', 'सेवा प्रदाता | BuildSpace'],
  '/suppliers': ['Materials | BuildSpace', 'निर्माण सामग्री | BuildSpace'],
  '/visualizer': ['AI Visualizer | BuildSpace', 'AI विज़ुअलाइज़र | BuildSpace'],
  '/visualizer/3d': ['3D Project Preview | BuildSpace', 'प्रोजेक्ट का 3D पूर्वावलोकन | BuildSpace'],
  '/settings': ['Settings | BuildSpace', 'सेटिंग्स | BuildSpace'],
  '/feed': ['My Feed | BuildSpace', 'मेरी फ़ीड | BuildSpace'],
  '/profile': ['Builder profile | BuildSpace', 'बिल्डर प्रोफ़ाइल | BuildSpace'],
  '/projects/new': ['New project | BuildSpace', 'नया प्रोजेक्ट | BuildSpace'],
  '/login': ['Sign in | BuildSpace', 'साइन इन | BuildSpace'],
  '/signup': ['Create account | BuildSpace', 'खाता बनाएँ | BuildSpace'],
  '/forgot-password': ['Reset password | BuildSpace', 'पासवर्ड रीसेट करें | BuildSpace'],
};

export function PageTitle() {
  const { l } = useLanguage();
  const pathname = usePathname();

  useEffect(() => {
    const section = pathname.startsWith('/feed/') ? '/feed' : pathname.startsWith('/profile/') ? '/profile' : pathname;
    const title = Object.hasOwn(titles, section) ? titles[section] : isSavedProjectPath(pathname)
      ? ['Saved estimate | BuildSpace', 'सहेजा गया अनुमान | BuildSpace']
      : ['Page not found | BuildSpace', 'पेज नहीं मिला | BuildSpace'];
    document.title = l(title[0], title[1]);
  }, [l, pathname]);

  return null;
}
