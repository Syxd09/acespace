'use client';

import React, { useState } from 'react';

interface EdgeProfile {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  visualDetail: string;
  idealFor: string;
  shadowQuality: string;
}

const edgeProfiles: EdgeProfile[] = [
  {
    id: 'shark-nose',
    name: 'Mitred Shark-Nose',
    subtitle: 'Contemporary floating edge',
    description: 'An undercut 45-degree angle that creates the visual illusion of a delicate, razor-thin floating worktop while concealing a reinforced 50mm solid sub-structure.',
    visualDetail: '45° reverse chamfer undercut with 12mm visible leading edge',
    idealFor: 'Contemporary kitchen islands, monolithic reception bars, executive credenzas',
    shadowQuality: 'Deep underside linear shadow band that detaches the counter from base cabinetry'
  },
  {
    id: 'square-micro',
    name: 'Square Micro-Radius',
    subtitle: 'Pure architectural precision',
    description: 'A crisp, rectilinear 90-degree edge softened with a precision 1.5mm to 2mm micro-radius to eliminate sharpness while preserving pure volumetric geometry.',
    visualDetail: '90° square profile with CNC 2mm pencil round softening',
    idealFor: 'Minimalist bath vanities, vertical wall panelling, modular conference tables',
    shadowQuality: 'Sharp, clean shadow definition with subtle specular light catching the apex'
  },
  {
    id: 'waterfall-cascade',
    name: 'Waterfall Mitred Cascade',
    subtitle: 'Continuous volumetric flow',
    description: 'A precision 45-degree compound mitre join connecting horizontal countertops to vertical gable ends with unbroken grain alignment.',
    visualDetail: '45° precision laser-mitred seamless joinery',
    idealFor: 'Free-standing kitchen islands, reception desk ends, retail plinths',
    shadowQuality: 'Zero seam line; the plane transitions seamlessly around the corner'
  },
  {
    id: 'soft-chamfer',
    name: 'Soft Bevelled Chamfer',
    subtitle: 'Tactile architectural presence',
    description: 'A calibrated 3mm to 6mm top chamfer that introduces a subtle angled facet, catching ambient downlight and offering a soft, ergonomic resting touch for the arm.',
    visualDetail: '45° top facet bevel with hand-honed satin finish',
    idealFor: 'Café counters, hospitality bars, collaborative workbench edges',
    shadowQuality: 'Dual light-break: top facet reflects overhead light while body recedes'
  },
  {
    id: 'integrated-cove',
    name: 'Integrated Cove Transition',
    subtitle: 'Seamless hygienic curvature',
    description: 'A continuous internal radius curve joining horizontal countertops to vertical backsplashes, eliminating all right-angle corners and silicone joints.',
    visualDetail: '10mm internal concave radius without seams',
    idealFor: 'Commercial kitchens, healthcare vanities, wet areas',
    shadowQuality: 'Smooth, unbroken gradient with zero dirt traps or grout lines'
  }
];

function EdgeProfileDiagram({ id }: { id: string }) {
  const strokeInk = '#1e211d';
  const muted = '#667066';
  const accent = '#c4433d';
  const slabFill = '#f2efe9';
  const slabShadow = '#c9c2b4';
  const cabinetFill = 'rgba(30, 33, 29, 0.08)';

  return (
    <div
      style={{
        background: '#eeece6',
        border: '1px solid rgba(30, 33, 29, 0.12)',
        padding: '18px 20px 14px',
        marginBottom: '24px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '10px',
        }}
      >
        <span
          style={{
            fontSize: '10px',
            fontFamily: 'Urbanist, sans-serif',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            color: muted,
            fontWeight: 600,
          }}
        >
          Cross-Section Profile Diagram
        </span>
        <span
          style={{
            fontSize: '10px',
            fontFamily: 'Urbanist, sans-serif',
            color: accent,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            fontWeight: 600,
          }}
        >
          Scale 1:1 Detail
        </span>
      </div>

      {id === 'shark-nose' && (
        <svg viewBox="0 0 420 155" width="100%" height="145" role="img" aria-label="Mitred Shark-Nose cross-section diagram">
          <defs>
            <pattern id="hatch-sn" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(30,33,29,0.12)" strokeWidth="1" />
            </pattern>
          </defs>
          {/* Base cabinetry */}
          <rect x="30" y="96" width="180" height="44" fill={cabinetFill} stroke="rgba(30,33,29,0.22)" strokeDasharray="3 3" />
          <text x="44" y="122" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif" letterSpacing="0.06em">BASE CABINETRY</text>

          {/* Reinforced sub-structure */}
          <rect x="30" y="54" width="195" height="42" fill="url(#hatch-sn)" stroke="rgba(30,33,29,0.25)" />
          <text x="44" y="79" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">50MM SUB-STRUCTURE</text>

          {/* Corian Shark-Nose Slab Profile */}
          <polygon
            points="30,34 345,34 345,48 250,96 30,96"
            fill={slabFill}
            stroke={strokeInk}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Subtle top surface highlight */}
          <line x1="31" y1="36" x2="344" y2="36" stroke="#ffffff" strokeWidth="1.5" />

          {/* Dimension: 12mm leading edge */}
          <line x1="358" y1="34" x2="358" y2="48" stroke={accent} strokeWidth="1.4" />
          <line x1="353" y1="34" x2="363" y2="34" stroke={accent} strokeWidth="1.2" />
          <line x1="353" y1="48" x2="363" y2="48" stroke={accent} strokeWidth="1.2" />
          <text x="368" y="44" fontSize="10" fill={accent} fontFamily="Urbanist, sans-serif" fontWeight="600">12mm</text>

          {/* 45° Undercut Callout */}
          <path d="M 290,76 L 315,96 L 348,96" fill="none" stroke={accent} strokeWidth="1.2" />
          <circle cx="290" cy="76" r="2.5" fill={accent} />
          <text x="278" y="112" fontSize="10" fill={strokeInk} fontFamily="Urbanist, sans-serif" fontWeight="600">45° Reverse Undercut</text>
          <text x="278" y="125" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">Floating shadow gap</text>
        </svg>
      )}

      {id === 'square-micro' && (
        <svg viewBox="0 0 420 155" width="100%" height="145" role="img" aria-label="Square Micro-Radius cross-section diagram">
          {/* Base cabinetry */}
          <rect x="30" y="96" width="210" height="44" fill={cabinetFill} stroke="rgba(30,33,29,0.22)" strokeDasharray="3 3" />
          <text x="44" y="122" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif" letterSpacing="0.06em">BASE CABINETRY</text>

          {/* Square Micro-Radius Slab */}
          <path
            d="M 30,44 L 284,44 Q 290,44 290,50 L 290,90 Q 290,96 284,96 L 30,96 Z"
            fill={slabFill}
            stroke={strokeInk}
            strokeWidth="2"
          />
          <line x1="31" y1="46" x2="283" y2="46" stroke="#ffffff" strokeWidth="1.5" />

          {/* Thickness Dimension */}
          <line x1="306" y1="44" x2="306" y2="96" stroke={strokeInk} strokeWidth="1.2" />
          <line x1="301" y1="44" x2="311" y2="44" stroke={strokeInk} strokeWidth="1.2" />
          <line x1="301" y1="96" x2="311" y2="96" stroke={strokeInk} strokeWidth="1.2" />
          <text x="316" y="73" fontSize="10" fill={strokeInk} fontFamily="Urbanist, sans-serif" fontWeight="600">12 / 19mm</text>

          {/* Zoomed Apex Circle */}
          <circle cx="288" cy="46" r="14" fill="none" stroke={accent} strokeWidth="1.3" strokeDasharray="3 2" />
          <line x1="300" y1="38" x2="334" y2="24" stroke={accent} strokeWidth="1.2" />
          <text x="338" y="25" fontSize="10" fill={accent} fontFamily="Urbanist, sans-serif" fontWeight="600">R 1.5–2mm</text>
          <text x="338" y="38" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">CNC Pencil Softening</text>
        </svg>
      )}

      {id === 'waterfall-cascade' && (
        <svg viewBox="0 0 420 155" width="100%" height="145" role="img" aria-label="Waterfall Mitred Cascade cross-section diagram">
          {/* Cabinet core behind waterfall */}
          <rect x="40" y="64" width="218" height="76" fill={cabinetFill} stroke="rgba(30,33,29,0.2)" strokeDasharray="3 3" />
          <text x="56" y="106" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif" letterSpacing="0.06em">INTERNAL CARCASS</text>

          {/* Horizontal top slab */}
          <polygon
            points="40,36 286,36 258,64 40,64"
            fill={slabFill}
            stroke={strokeInk}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Vertical waterfall gable */}
          <polygon
            points="286,36 286,140 258,140 258,64"
            fill={slabShadow}
            stroke={strokeInk}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Continuous vein lines flowing unbroken across 45° mitre */}
          <path d="M 60,46 Q 150,42 276,46 Q 272,95 276,136" fill="none" stroke="rgba(30,33,29,0.28)" strokeWidth="1.4" />
          <path d="M 85,55 Q 180,50 267,55 Q 264,100 267,136" fill="none" stroke="rgba(30,33,29,0.2)" strokeWidth="1.1" />

          {/* 45° Mitre Bond Line Highlight */}
          <line x1="286" y1="36" x2="258" y2="64" stroke={accent} strokeWidth="2.2" />
          <line x1="286" y1="36" x2="318" y2="24" stroke={accent} strokeWidth="1.2" />
          <text x="322" y="25" fontSize="10" fill={accent} fontFamily="Urbanist, sans-serif" fontWeight="600">45° Laser-Mitre</text>
          <text x="322" y="38" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">Invisible chemical weld</text>
          <text x="302" y="96" fontSize="9" fill={strokeInk} fontFamily="Urbanist, sans-serif" fontWeight="600">Unbroken</text>
          <text x="302" y="108" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">Through-Body Grain</text>
        </svg>
      )}

      {id === 'soft-chamfer' && (
        <svg viewBox="0 0 420 155" width="100%" height="145" role="img" aria-label="Soft Bevelled Chamfer cross-section diagram">
          {/* Base cabinetry */}
          <rect x="30" y="96" width="210" height="44" fill={cabinetFill} stroke="rgba(30,33,29,0.22)" strokeDasharray="3 3" />
          <text x="44" y="122" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif" letterSpacing="0.06em">BASE CABINETRY</text>

          {/* Soft Bevelled Chamfer Slab */}
          <polygon
            points="30,44 268,44 290,66 290,96 30,96"
            fill={slabFill}
            stroke={strokeInk}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="31" y1="46" x2="267" y2="46" stroke="#ffffff" strokeWidth="1.5" />

          {/* Overhead ambient light reflection arrows */}
          <line x1="278" y1="16" x2="278" y2="46" stroke={accent} strokeWidth="1.2" strokeDasharray="2 2" />
          <polygon points="278,49 275,43 281,43" fill={accent} />
          <line x1="278" y1="54" x2="312" y2="34" stroke={accent} strokeWidth="1.3" />
          <polygon points="315,32 308,33 311,38" fill={accent} />

          {/* Callouts */}
          <text x="322" y="34" fontSize="10" fill={accent} fontFamily="Urbanist, sans-serif" fontWeight="600">45° Top Facet (3–6mm)</text>
          <text x="322" y="48" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">Catches ambient light</text>
          <text x="322" y="76" fontSize="9" fill={strokeInk} fontFamily="Urbanist, sans-serif" fontWeight="600">Hand-Honed Satin</text>
          <text x="322" y="89" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">Soft ergonomic edge</text>
        </svg>
      )}

      {id === 'integrated-cove' && (
        <svg viewBox="0 0 420 155" width="100%" height="145" role="img" aria-label="Integrated Cove Transition cross-section diagram">
          {/* Wall behind backsplash */}
          <rect x="28" y="16" width="24" height="124" fill={cabinetFill} stroke="rgba(30,33,29,0.2)" strokeDasharray="3 3" />
          <text x="12" y="88" fontSize="8" fill={muted} fontFamily="Urbanist, sans-serif" transform="rotate(-90 22 88)">WALL SUBSTRATE</text>

          {/* Continuous Cove Backsplash + Countertop */}
          <path
            d="M 52,20 L 74,20 L 74,72 Q 74,90 92,90 L 310,90 L 310,114 L 52,114 Z"
            fill={slabFill}
            stroke={strokeInk}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Cove radius highlight */}
          <path d="M 74,72 Q 74,90 92,90" fill="none" stroke={accent} strokeWidth="2.5" />
          <line x1="81" y1="83" x2="128" y2="50" stroke={accent} strokeWidth="1.2" />
          <circle cx="81" cy="83" r="2.5" fill={accent} />

          <text x="134" y="48" fontSize="10" fill={accent} fontFamily="Urbanist, sans-serif" fontWeight="600">R 10mm Internal Cove</text>
          <text x="134" y="62" fontSize="9" fill={muted} fontFamily="Urbanist, sans-serif">Zero silicone · Zero dirt trap</text>
          <text x="320" y="106" fontSize="9" fill={strokeInk} fontFamily="Urbanist, sans-serif" fontWeight="600">Seamless Worktop</text>
        </svg>
      )}
    </div>
  );
}

export default function EdgeProfileCatalog() {
  const [selectedEdge, setSelectedEdge] = useState<EdgeProfile>(edgeProfiles[0]);

  return (
    <div className="edge-profile-catalog" style={{ marginTop: '50px', marginBottom: '80px' }}>
      <div className="edge-profile-split">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {edgeProfiles.map((edge) => (
            <button
              key={edge.id}
              type="button"
              onClick={() => setSelectedEdge(edge)}
              style={{
                textAlign: 'left',
                padding: '20px 24px',
                border: '1px solid var(--line)',
                background: selectedEdge.id === edge.id ? 'var(--ink)' : 'transparent',
                color: selectedEdge.id === edge.id ? '#fff' : 'var(--ink)',
                transition: 'all 0.25s ease',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
              }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: '16px', fontWeight: 500 }}>{edge.name}</strong>
                <span style={{ fontSize: '11px', fontFamily: 'Urbanist, sans-serif', opacity: 0.7, textTransform: 'uppercase' }}>
                  {edge.subtitle}
                </span>
              </div>
              <span style={{ fontSize: '18px', opacity: selectedEdge.id === edge.id ? 1 : 0.4 }}>→</span>
            </button>
          ))}
        </div>

        <div
          style={{
            background: '#dcd7cd',
            padding: '40px',
            border: '1px solid var(--line)',
            minHeight: '380px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <span className="eyebrow" style={{ color: '#667066', marginBottom: '12px', display: 'block' }}>
              Edge Specification / {selectedEdge.id}
            </span>
            <h3 style={{ fontSize: '32px', fontWeight: 400, letterSpacing: '-0.04em', margin: '0 0 16px' }}>
              {selectedEdge.name}
            </h3>
            <p style={{ fontSize: '15px', lineHeight: 1.7, color: '#4a5249', marginBottom: '22px' }}>
              {selectedEdge.description}
            </p>

            {/* Pictorial Cross-Section Diagram */}
            <EdgeProfileDiagram id={selectedEdge.id} />
          </div>

          <div className="edge-profile-meta">
            <div>
              <span style={{ display: 'block', fontSize: '10px', fontFamily: 'Urbanist, sans-serif', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '4px' }}>
                Geometry & Detail
              </span>
              <strong style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink)' }}>
                {selectedEdge.visualDetail}
              </strong>
            </div>

            <div>
              <span style={{ display: 'block', fontSize: '10px', fontFamily: 'Urbanist, sans-serif', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '4px' }}>
                Shadow & Light Interaction
              </span>
              <strong style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink)' }}>
                {selectedEdge.shadowQuality}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
