'use client';

import React from 'react';

interface FinishItem {
  num: string;
  phase: string;
  title: string;
  description: string;
  footerLabel: string;
  footerValue: string;
  pattern: 'solid' | 'veined' | 'particulate' | 'translucent';
}

const finishItems: FinishItem[] = [
  {
    num: '01',
    phase: 'Solids',
    title: 'Solid Colors',
    description: 'Clean, uniform colors with a smooth, satin touch for seamless surfaces.',
    footerLabel: 'Composition',
    footerValue: 'Homogeneous',
    pattern: 'solid',
  },
  {
    num: '02',
    phase: 'Veined',
    title: 'Veined & Marble',
    description: 'Flowing veined patterns that run through the entire slab thickness, continuous across edges.',
    footerLabel: 'Grain',
    footerValue: 'Through-Body',
    pattern: 'veined',
  },
  {
    num: '03',
    phase: 'Aggregates',
    title: 'Textured & Terrazzo',
    description: 'Natural mineral flecks that add depth and subtle texture to busy countertops.',
    footerLabel: 'Texture',
    footerValue: 'Tactile Matrix',
    pattern: 'particulate',
  },
  {
    num: '04',
    phase: 'Translucent',
    title: 'Translucent & Backlit',
    description: 'Sheets that softly diffuse light, perfect for illuminated bars, reception counters, and feature walls.',
    footerLabel: 'Luminance',
    footerValue: 'Diffused',
    pattern: 'translucent',
  },
];

export default function MaterialFinishesRail() {
  const handleSelectFinish = (pattern: FinishItem['pattern']) => {
    if (typeof window === 'undefined') return;

    // 1. Dispatch custom event so ColourLibrary immediately selects the filter
    window.dispatchEvent(
      new CustomEvent('acespaces:select-pattern', { detail: { pattern } })
    );

    // 2. Sync URL query param cleanly without full reload
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('pattern', pattern);
      url.hash = 'library';
      window.history.replaceState({}, '', url.toString());
    } catch {}

    // 3. Smooth scroll down to #library (use Lenis if active, else native smooth scroll)
    const libraryEl = document.getElementById('library');
    const lenis = (window as unknown as { __lenis?: { scrollTo: (target: HTMLElement | string, opts?: { offset?: number; duration?: number }) => void } }).__lenis;
    if (lenis && libraryEl) {
      lenis.scrollTo(libraryEl, { offset: -90, duration: 1.0 });
    } else if (libraryEl) {
      libraryEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="sequence-monograph-rail">
      {finishItems.map((item) => (
        <button
          key={item.pattern}
          type="button"
          onClick={() => handleSelectFinish(item.pattern)}
          className="sequence-step-item"
          aria-label={`Filter library by ${item.title}`}
          style={{
            border: 'none',
            padding: 0,
            margin: 0,
            textAlign: 'left',
            font: 'inherit',
            color: 'inherit',
            cursor: 'pointer',
            width: '100%',
            background: 'transparent',
          }}
        >
          <div className="sequence-step-header" style={{ width: '100%' }}>
            <span className="sequence-step-num">{item.num}</span>
            <span className="sequence-step-divider">—</span>
            <span className="sequence-step-phase">{item.phase}</span>
            <div className="sequence-step-line" />
          </div>
          <div className="sequence-step-body" style={{ paddingTop: '8px', width: '100%' }}>
            <h3 className="sequence-step-title" style={{ fontSize: '19px' }}>
              {item.title}
            </h3>
            <p className="sequence-step-desc">{item.description}</p>
            <div className="sequence-step-footer" style={{ width: '100%' }}>
              <span className="sequence-footer-label">{item.footerLabel}</span>
              <span className="sequence-footer-val">{item.footerValue}</span>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
