import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Privacy Policy | Ace Spaces — Architectural Mineral Foundry',
  description: 'Privacy and data protection policy for Ace Spaces architectural clients, specifiers, and studio partners.',
  alternates: {
    canonical: `${SITE_URL}/privacy`,
  },
};

export default function PrivacyPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper, #f5f4ee)', color: 'var(--ink, #1a1d19)' }}>
      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '140px 24px 80px' }}>
        <div style={{ marginBottom: '40px' }}>
          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted, #788078)' }}>
            Governance &amp; Legal Standards
          </span>
          <h1 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: 'clamp(36px, 5vw, 48px)', fontWeight: 500, margin: '8px 0 16px', letterSpacing: '-0.03em', lineHeight: 1.15, color: '#1a1d19' }}>
            Privacy <i>Policy.</i>
          </h1>
          <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#596059' }}>
            Last updated: September 2026, Bengaluru
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '36px', fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', lineHeight: 1.8, fontSize: '15px', color: '#2f352e' }}>
          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>01.</span>
              <span>Architectural Client Information &amp; Data Collection</span>
            </h2>
            <p>
              Ace Spaces (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) respects the confidentiality and proprietary nature of all architectural projects, commercial tenders, and private residential inquiries. When you interact with our platform to order material sample specimens, request formulation monographs, or submit project blueprints, we collect relevant professional information such as your name, studio affiliation, email, delivery address, and project specifications.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>02.</span>
              <span>Purpose of Processing &amp; Sample Fulfillment</span>
            </h2>
            <p>
              We process your information exclusively to:
            </p>
            <ul style={{ paddingLeft: '24px', marginTop: '8px' }}>
              <li>Coordinate express courier dispatch of architectural solid surface samples to your studio.</li>
              <li>Provide technical CAD/BIM data sheets, edge profiling guidance, and fabrication consultations.</li>
              <li>Deliver quarterly editions of the Specifier Dispatch if you have opted in.</li>
              <li>Manage client accounts, project status tracking, and sample tray shortlists via secure browser session tokens.</li>
            </ul>
          </section>

          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>03.</span>
              <span>Confidentiality of Architectural Briefs</span>
            </h2>
            <p>
              All proprietary project drawings, CAD files, material schedules, and bespoke formulation requests submitted via our contact forms or studio console remain strictly confidential. Ace Spaces does not sell, license, or disclose your project data to third-party advertising brokers.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>04.</span>
              <span>Data Retention &amp; Studio Rights</span>
            </h2>
            <p>
              You maintain the right to inspect, update, or request full deletion of your contact records, dispatch subscriptions, or order history at any time by contacting our studio team at <a href="mailto:studio@acespaces.in" style={{ color: '#1a1d19', textDecoration: 'underline' }}>studio@acespaces.in</a>.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--line, #ddd8ce)', paddingTop: '24px' }}>
            <h2 style={{ fontFamily: 'Manrope, system-ui, -apple-system, sans-serif', fontSize: '20px', fontWeight: 600, margin: '0 0 12px', color: '#1a1d19', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', color: '#788078', fontWeight: 500, letterSpacing: '0.04em' }}>05.</span>
              <span>Cookies &amp; Telemetry Architecture</span>
            </h2>
            <p>
              We implement minimal, privacy-first storage. Strictly essential cookies retain your sample tray selections, security tokens, and CAD download access. Performance telemetry is deactivated until explicit affirmative consent is provided. You may adjust or revoke your consent preferences at any time using the <em>Cookie Preferences</em> trigger situated in the website footer.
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
