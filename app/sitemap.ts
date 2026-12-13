import { MetadataRoute } from 'next';
import { materials as defaultMaterials } from '@/data/materials';
import { productsData } from '@/data/products';
import { applicationSectors } from '@/data/applications';
import { projects as defaultProjects } from '@/data/projects';
import { journalArticles as defaultArticles } from '@/data/journal';
import { getSiteContent } from '@/data/contentStore';
import { SITE_URL } from '@/lib/siteConfig';

const BASE_URL = SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const content = getSiteContent();

  const materials = content.materials && content.materials.length > 0 ? content.materials : defaultMaterials;
  const projects = content.projects && content.projects.length > 0 ? content.projects : defaultProjects;
  const journalArticles = content.journalArticles && content.journalArticles.length > 0 ? content.journalArticles : defaultArticles;

  // Static core routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/materials`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/products`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/configurator`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/basin-configurator`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/applications`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/fabrication`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/projects`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/journal`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/consultation`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/certifications`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: `${BASE_URL}/guarantee`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: `${BASE_URL}/astm-fire-rated`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/greenguard-gold`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/nsf-ansi-51`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  // Dynamic Material routes
  const materialRoutes: MetadataRoute.Sitemap = materials.map((mat) => ({
    url: `${BASE_URL}/materials/${mat.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  // Dynamic Application sector routes
  const applicationRoutes: MetadataRoute.Sitemap = applicationSectors.map((sector) => ({
    url: `${BASE_URL}/applications/${sector.id}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // Dynamic Project case study routes
  const projectRoutes: MetadataRoute.Sitemap = projects.map((proj) => ({
    url: `${BASE_URL}/projects/${proj.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  // Dynamic Journal routes
  const journalRoutes: MetadataRoute.Sitemap = journalArticles.map((art) => ({
    url: `${BASE_URL}/journal/${art.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  // Dynamic Product routes
  const productRoutes: MetadataRoute.Sitemap = productsData.map((prod) => ({
    url: `${BASE_URL}/products/${prod.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...materialRoutes,
    ...productRoutes,
    ...applicationRoutes,
    ...projectRoutes,
    ...journalRoutes,
  ];
}
