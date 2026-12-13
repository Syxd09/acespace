import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Architectural Technical Governance & Certifications | Ace Spaces',
  description:
    'Comprehensive technical certification registry for Ace Spaces solid surfaces: UL GREENGUARD Gold, NSF/ANSI 51 Food Safe, ASTM E84 Class 1 Fire Rated, Zero Silica compliance, and ISO quality assurances.',
  keywords: [
    'architectural material certifications',
    'solid surface standards India',
    'GREENGUARD Gold Corian',
    'NSF 51 food safe worktops',
    'ASTM Class 1 fire rating Bangalore',
    'zero silica architectural surfaces',
  ],
  alternates: {
    canonical: `${SITE_URL}/certifications`,
  },
  openGraph: {
    title: 'Architectural Technical Governance & Certifications | Ace Spaces',
    description:
      'UL GREENGUARD Gold, NSF/ANSI 51 Food Safe, ASTM E84 Class 1 Fire Rated, and 0.00% Zero Silica certifications.',
    url: `${SITE_URL}/certifications`,
  },
};

const CERTIFICATIONS = [
  {
    code: 'UL 2818',
    title: 'GREENGUARD Gold Certified',
    badge: 'Air Quality & Zero VOC',
    summary:
      'Rigorous limits on chemical emissions and zero respirable crystalline silica. Certified safe for children, schools, cleanrooms, and pediatric healthcare environments.',
    metrics: ['TVOC < 0.22 mg/m³', 'Zero Crystalline Silica (0.00% RCS)', 'LEED v4 EQ Credit'],
    href: '/certifications/greenguard-gold',
  },
  {
    code: 'NSF / ANSI 51',
    title: 'NSF/ANSI 51 Food Safe',
    badge: 'Hygiene & Culinary Contact',
    summary:
      'Certified for direct food contact and splash zones. Non-porous monolithic structure eliminates food grease absorption, cross-contamination, and microbial buildup.',
    metrics: ['Water Absorption < 0.04%', 'ASTM G21 Zero Fungal Growth', 'Coved Splashbacks'],
    href: '/certifications/nsf-ansi-51',
  },
  {
    code: 'ASTM E84',
    title: 'ASTM Class 1 Fire Rated',
    badge: 'Fire Code Life Safety',
    summary:
      'Class 1 (Class A) surface burning characteristics with Flame Spread Index < 25. Formulated with 66% mineral ATH that releases cooling steam under fire exposure.',
    metrics: ['FSI ≤ 25 (Typ. 15)', 'Smoke Index < 50', 'Zero Burning Droplets (d0)'],
    href: '/certifications/astm-fire-rated',
  },
  {
    code: 'ISO 9001 / 14001',
    title: 'Quality & Environmental Governance',
    badge: 'Foundry Standards',
    summary:
      'Precision manufacturing calibration, traceable slab batch chemistry, 5-axis CNC digital fabrication tolerances, and sustainable zero-landfill offcut recovery programs.',
    metrics: ['100% Traceable Slab Serialisation', '±0.5mm Atelier CNC Tolerance', 'Renewable Material Lifecycle'],
    href: '/about#foundation',
  },
];

export default function CertificationsHubPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper, #f5f4ee)', color: 'var(--ink, #1a1d19)', fontFamily: 'Manrope, system-ui, -apple-system, sans-serif' }}>
      <main style={{ maxWidth: '1360px', margin: '0 auto', padding: '140px 24px 100px' }}>
        
        {/* Header */}
        <div style={{ borderBottom: '1px solid var(--line, rgba(30, 33, 29, 0.18))', paddingBottom: '36px', marginBottom: '48px' }}>
          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted, #788078)', display: 'block', marginBottom: '12px' }}>
            Technical Standards, Material Safety and Building Compliance
          </span>
          <h1 style={{ fontSize: 'clamp(40px, 6vw, 72px)', lineHeight: 1.02, margin: '0 0 24px', letterSpacing: '-0.05em', color: 'var(--ink, #1e211d)' }}>
            Technical Standards &amp;
            <br />
            Material <i>certifications.</i>
          </h1>
          <p style={{ fontSize: '17px', lineHeight: 1.65, color: '#4a5249', maxWidth: '820px', margin: 0 }}>
            Authentic DuPont™ Corian® solid surfaces tested and certified for indoor air quality, food safety, fire performance, and zero crystalline silica.
          </p>
        </div>

        {/* Certifications Cards Grid - 4 In A Row */}
        <div className="certifications-cards-grid">
          {CERTIFICATIONS.map((cert) => (
            <div
              key={cert.code}
              className="cert-card-item"
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '16px' }}>
                  <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                    {cert.code}
                  </span>
                  <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9.5px', background: 'rgba(30,33,29,0.06)', padding: '3px 7px', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'right' }}>
                    {cert.badge}
                  </span>
                </div>

                <h2 style={{ fontSize: 'clamp(18px, 1.35vw, 22px)', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.25, margin: '0 0 14px', color: '#1a1d19' }}>
                  {cert.title}
                </h2>

                <p style={{ fontSize: '13.5px', lineHeight: 1.65, color: '#4a5249', margin: '0 0 20px' }}>
                  {cert.summary}
                </p>

                <div style={{ borderTop: '1px solid rgba(30,33,29,0.1)', paddingTop: '16px', marginBottom: '24px' }}>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {cert.metrics.map((m, i) => (
                      <li key={i} style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#1a1d19', display: 'flex', alignItems: 'flex-start', gap: '8px', lineHeight: 1.45 }}>
                        <span style={{ color: '#2e7d32', flexShrink: 0, marginTop: '1px' }}>✓</span>
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <Link
                href={cert.href}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '11px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#1a1d19',
                  textDecoration: 'none',
                  paddingTop: '14px',
                  borderTop: '1px solid var(--line, rgba(30,33,29,0.18))',
                }}
              >
                Inspect Technical Dossier <span>→</span>
              </Link>
            </div>
          ))}
        </div>

        {/* Global Compliance Statement */}
        <div style={{ background: '#141713', color: '#e9e8e2', padding: '48px 40px', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '56px' }}>
          <div className="certifications-compliance-grid">
            <div>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: 'var(--brand-red, #c4433d)', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '10px' }}>
                Zero Crystalline Silica Declaration (RCS Safety)
              </span>
              <h3 style={{ fontSize: '26px', fontWeight: 600, letterSpacing: '-0.03em', color: '#fff', margin: '0 0 16px' }}>
                100% Non-Hazardous to Cut, Route &amp; Polish
              </h3>
              <p style={{ fontSize: '14px', lineHeight: 1.7, color: '#c2cdc2', margin: 0 }}>
                Unlike engineered quartz, solid surface contains <strong>0.00% crystalline silica</strong>. Fabricating, routing, and sanding produce zero toxic silica dust—ensuring safety for workshop craftspeople, site workers, and occupants.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', borderLeft: '1px solid rgba(255,255,255,0.15)', paddingLeft: '32px' }}>
              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#fff' }}>
                ✓ Certified Zero RCS (Respirable Crystalline Silica)
              </div>
              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#fff' }}>
                ✓ Safe for Dry Cutting &amp; CNC Routing
              </div>
              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#fff' }}>
                ✓ Complies with OSHA &amp; Safe Work Australia Rules
              </div>
              <Link
                href="/consultation"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: '#e9e8e2',
                  color: '#141713',
                  padding: '12px 20px',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '11px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                  marginTop: '12px',
                  alignSelf: 'flex-start',
                }}
              >
                Request Certificates →
              </Link>
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderTop: '1px solid var(--line, rgba(30,33,29,0.18))', paddingTop: '28px' }}>
          <Link href="/guarantee" style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#1a1d19', textDecoration: 'none' }}>
            ← Inspect 10-Year Renewable Guarantee
          </Link>
          <Link href="/consultation" style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#1a1d19', textDecoration: 'none', fontWeight: 600 }}>
            Project Consultation Form →
          </Link>
        </div>

      </main>
    </div>
  );
}
