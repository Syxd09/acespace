import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Project Consultation & CAD Submission | Ace Spaces',
  description:
    'Submit architectural CAD drawings, project briefs, and fabrication timelines to the Ace Spaces studio desk in Bengaluru for DuPont™ Corian® solid surface execution.',
  alternates: {
    canonical: `${SITE_URL}/consultation`,
  },
  openGraph: {
    title: 'Project Consultation & CAD Submission | Ace Spaces',
    description:
      'Direct architectural consultation for monolithic kitchen islands, commercial washplanes, and thermoformed solid surface installations.',
    url: `${SITE_URL}/consultation`,
  },
};

export default function ConsultationLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
