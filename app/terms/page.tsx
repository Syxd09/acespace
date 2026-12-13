import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Terms of Architectural Specification | Ace Spaces',
  description: 'Terms of architectural specification, material supply tolerances, and 10-year renewable guarantee for Ace Spaces solid surfaces.',
  alternates: {
    canonical: `${SITE_URL}/terms`,
  },
};

export default function TermsPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper, #f5f4ee)', color: 'var(--ink, #1a1d19)' }}>
      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '140px 24px 80px' }}>
        <div style={{ marginBottom: '40px' }}>
          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted, #788078)' }}>
            Foundry Specification Standards
          </span>
          <h1 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: 'clamp(36px, 5vw, 48px)', fontWeight: 500, margin: '8px 0 16px', letterSpacing: '-0.03em', lineHeight: 1.15, color: '#1a1d19' }}>
            Terms of Architectural <i>Specification.</i>
          </h1>
          <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#596059' }}>
            Edition 2026.1, Mineral Composites &amp; Slabs
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '36px', fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', lineHeight: 1.8, fontSize: '15px', color: '#2f352e' }}>
          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>01.</span>
              <span>Material Consistency &amp; Natural Mineral Formulation</span>
            </h2>
            <p>
              Ace Spaces surfaces are formulated from premium aluminum trihydrate (ATH) and advanced cross-linked acrylic resins. While solid color formulations (Noma series) maintain rigorous Delta E &lt; 0.5 color consistency, particulate, terrazzo, and veined collections (Alto &amp; Strata series) exhibit organic particulate dispersion inherent to cast mineral production.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>02.</span>
              <span>Fabrication &amp; Seamless Thermo-Welding Standards</span>
            </h2>
            <p>
              To achieve imperceptible joint lines (&lt; 0.08mm) and maintain the monolithic integrity of Ace Spaces architectural features, fabrication must follow our certified adhesive guidelines. Only Ace Spaces two-component reactive methacrylate color-matched adhesives may be specified for structural seams.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>03.</span>
              <span>Sample Specimen Orders &amp; Delivery</span>
            </h2>
            <p>
              Standard 100mm × 100mm curated specimens and bespoke custom sample boxes ordered via the Sample Tray are provided complimentary to registered architectural practices, interior designers, and commercial specifiers. Specimens represent typical color and finish at the time of casting.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>04.</span>
              <span>10-Year Renewable Guarantee</span>
            </h2>
            <p>
              All properly fabricated and installed Ace Spaces interior surfaces are backed by our 10-Year Renewable Guarantee covering material delamination, structural cracking under standard thermal conditions, and porosity breakdown. Because our surfaces are solid through-body, scratches or surface blemishes are 100% renewable on-site with standard orbital honing pads.
            </p>
          </section>
        </div>

        <div style={{ marginTop: '60px', paddingTop: '24px', borderTop: '1px solid var(--line, #ddd8ce)' }}>
          <Link href="/" style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#1a1d19', textDecoration: 'none' }}>
            ← Return to Ace Spaces Homepage
          </Link>
        </div>
      </main>
    </div>
  );
}
