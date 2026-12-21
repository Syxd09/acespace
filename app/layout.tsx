import type { Metadata, Viewport } from 'next';
import { Epilogue, Manrope, Oswald, Urbanist } from 'next/font/google';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { SampleProvider } from '@/context/SampleContext';
import { SiteContentProvider } from '@/context/SiteContentContext';
import SampleTray from '@/components/SampleTray';
import PageTransition from '@/components/PageTransition';
import SmoothScroll from '@/components/SmoothScroll';
import GlobalScrollObserver from '@/components/GlobalScrollObserver';
import ArchitecturalAIBot from '@/components/ArchitecturalAIBot';
import CookieConsent from '@/components/CookieConsent';
import { SITE_URL } from '@/lib/siteConfig';

// Self-hosted Google Fonts via next/font (zero render-blocking requests, zero CLS)
const urbanist = Urbanist({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-urbanist',
  display: 'swap',
});

const epilogue = Epilogue({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-epilogue',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const oswald = Oswald({
  subsets: ['latin'],
  weight: ['200', '300', '400', '500', '600'],
  variable: '--font-oswald',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#e9e8e2',
};

// Root layout for Ace Spaces India architectural platform

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Ace Spaces - Material, made architectural',
    template: '%s | Ace Spaces',
  },
  description:
    'Ace Spaces is the primary architectural raw material hub and authorized DuPont™ Corian® solid surface distributor in Bengaluru, India. Supplying calibrated mineral slabs (3660×760mm, 12mm & 19mm), 5-axis CNC digital fabrication, thermoforming, and foundational materials powering Coro Crafted Collective.',
  keywords: [
    'architectural materials',
    'DuPont Corian',
    'DuPont Corian Bangalore',
    'solid surface slabs India',
    'Coro Crafted Collective',
    'through-body mineral surfaces',
    '5-axis CNC fabrication',
    'vacuum thermoforming',
    'Bengaluru architectural foundry',
    'specifier sample box',
    'zero-silica countertops',
    'zero crystalline silica solid surface',
    'monolithic kitchen island',
    'commercial washplane troughs',
    'seamless integrated sinks',
    'hospitality reception desk fabrication',
  ],
  authors: [{ name: 'Ace Spaces Architectural Foundry', url: 'https://acespacesindia.vercel.app' }],
  creator: 'Ace Spaces Private Limited',
  publisher: 'Ace Spaces Private Limited',
  category: 'Architecture & Building Materials',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/logo/icon-logo-transparent.png?v=2', type: 'image/png' },
      { url: '/favicon.ico?v=2', sizes: 'any' },
    ],
    shortcut: '/logo/icon-logo-transparent.png?v=2',
    apple: '/logo/icon-logo-transparent.png?v=2',
  },
  openGraph: {
    title: 'Ace Spaces - The Source of Material, Where Spaces Begin',
    description:
      'The primary raw material hub for architects, interior designers, and bespoke builders - supplying certified DuPont™ Corian® solid surfaces, mineral slabs, and digital fabrication in Bengaluru, India.',
    url: SITE_URL,
    siteName: 'Ace Spaces',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/assets/hero-ace.png',
        width: 1200,
        height: 630,
        alt: 'Ace Spaces - Architectural Solid Surfaces & Material Foundry',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ace Spaces - Material, made architectural',
    description:
      'Master architectural material hub and certified DuPont™ Corian® fabrication workshop in Bengaluru, India. Powering Coro Crafted Collective with zero-silica solid surfaces.',
    images: ['/assets/hero-ace.png'],
  },
  alternates: {
    canonical: SITE_URL,
    types: {
      'text/markdown': `${SITE_URL}/llms.txt`,
      'application/rss+xml': `${SITE_URL}/journal/feed.xml`,
    },
  },
};

const jsonLdGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'HomeAndConstructionBusiness',
      '@id': `${SITE_URL}/#organization`,
      name: 'Ace Spaces',
      legalName: 'Ace Spaces Private Limited',
      alternateName: [
        'Ace Spaces Architectural Materials',
        'Ace Spaces DuPont Corian Partner',
        'Ace Spaces Material Hub Bengaluru',
      ],
      image: `${SITE_URL}/assets/hero-ace.png`,
      logo: `${SITE_URL}/logo/icon-logo-transparent.png`,
      url: SITE_URL,
      telephone: '+919741044776',
      email: 'studio@acespaces.in',
      priceRange: '₹₹₹₹',
      description:
        'Primary architectural raw material hub, authorized DuPont™ Corian® solid surface master distributor, and 5-axis digital fabrication workshop in Bengaluru, India. Supplying calibrated through-body mineral slabs, thermoformed surfaces, and monolithic systems powering Coro Crafted Collective and leading spatial designers.',
      hasMap: 'https://maps.app.goo.gl/eNFxtR7WPqRS8gpd7',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Coro Crafted Collective & Ace Spaces Studio Headquarters',
        addressLocality: 'Bengaluru',
        addressRegion: 'Karnataka',
        postalCode: '560038',
        addressCountry: 'IN',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 12.9716,
        longitude: 77.6412,
      },
      areaServed: [
        { '@type': 'City', name: 'Bengaluru' },
        { '@type': 'AdministrativeArea', name: 'Karnataka' },
        { '@type': 'Country', name: 'India' },
      ],
      subOrganization: {
        '@type': 'Organization',
        name: 'Coro Crafted Collective',
        description: 'Bespoke collectible spatial furniture and monolithic interior systems fabricated by Ace Spaces.',
      },
      knowsAbout: [
        'DuPont™ Corian® Solid Surface Distribution',
        'Zero Crystalline Silica Mineral Substrates',
        '5-Axis CNC Digital Fabrication',
        'Vacuum Membrane Thermoforming (down to 25mm radius)',
        'Inconspicuous Molecular Seam Chemistry',
        'Monolithic Kitchen Islands & 45 deg  Mitred Waterfalls',
        'Integrated Zero-Silicone Washplane Basins',
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Ace Spaces Architectural Catalog',
        itemListElement: [
          {
            '@type': 'OfferCatalog',
            name: 'Through-Body Mineral Slabs (3660 × 760mm, 12mm & 19mm)',
          },
          {
            '@type': 'OfferCatalog',
            name: 'Architectural Systems (Benchtops, Sinks, Washplanes, Vanities, EOT, Bespoke)',
          },
          {
            '@type': 'OfferCatalog',
            name: 'Digital Fabrication Services (5-Axis CNC & Thermoforming)',
          },
        ],
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '09:00',
          closes: '19:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Saturday'],
          opens: '09:00',
          closes: '17:00',
        },
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'Ace Spaces',
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/materials?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${urbanist.variable} ${epilogue.variable} ${manrope.variable} ${oswald.variable}`}
    >
      <head>
        {/* Local Geo & Geographic Positioning Meta Tags */}
        <meta name="geo.region" content="IN-KA" />
        <meta name="geo.placename" content="Bengaluru" />
        <meta name="geo.position" content="12.9716;77.6412" />
        <meta name="ICBM" content="12.9716, 77.6412" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Epilogue:wght@300;400;500;600&family=Manrope:wght@400;500;600;700&family=Oswald:wght@200;300;400;500;600&family=Urbanist:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        {/* Agentic Browsing & AI Crawler Specification */}
        <link
          rel="alternate"
          type="text/markdown"
          title="Ace Spaces Studio Intelligence (LLM Specs)"
          href="/llms.txt"
        />
        {/* RSS / Syndication Feed */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Ace Spaces Architectural Journal Feed"
          href="/journal/feed.xml"
        />
        {/* Rich Structured Data (Schema.org Graph) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
        {/* Proactively unregister any legacy Service Worker & stale caches */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined') {
                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.getRegistrations().then(function(regs) {
                    regs.forEach(function(r) { r.unregister(); });
                  }).catch(function() {});
                }
                if ('caches' in window) {
                  caches.keys().then(function(keys) {
                    keys.forEach(function(k) { caches.delete(k); });
                  }).catch(function() {});
                }
              }
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        {/* WCAG 2.1 AAA Accessible Skip Link */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <SmoothScroll />
        <GlobalScrollObserver />
        <SiteContentProvider>
          <SampleProvider>
            <SiteHeader />
            <PageTransition>
              {children}
            </PageTransition>
            <SiteFooter />
            <SampleTray />
            <ArchitecturalAIBot />
            <CookieConsent />
          </SampleProvider>
        </SiteContentProvider>
      </body>
    </html>
  );
}
