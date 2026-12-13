'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSiteContent } from '@/context/SiteContentContext';
import { HeroSlide, SiteContent } from '@/data/contentTypes';
import { Material } from '@/data/materials';
import { ApplicationSector, ApplicationImage } from '@/data/applications';
import {
  JournalArticle,
  Project,
  StudioContactConfig,
  defaultStudioContact,
  AboutContentConfig,
  AboutPhilosophyPillar,
  defaultAboutContent,
} from '@/data/contentTypes';
import { generateWhatsAppUrl, cleanWhatsAppNumber } from '@/lib/whatsapp';
import {
  SampleOrder,
  ProjectInquiry,
  DispatchSubscriber,
  OrderStatus,
  InquiryStatus,
} from '@/data/orderStore';
import { REALTIME_CHANNEL_NAME, broadcastRealtimeEvent } from '@/lib/realtime';

type TabKey =
  | 'overview'
  | 'hero'
  | 'materials'
  | 'colors'
  | 'applications'
  | 'projects'
  | 'journal'
  | 'about'
  | 'media'
  | 'orders'
  | 'inquiries'
  | 'dispatch';

export default function AdminPage() {
  const {
    heroSlides: contextHeroSlides,
    materials: contextMaterials,
    applicationSectors: contextSectors,
    journalArticles: contextJournals,
    projects: contextProjects,
    studioContact: contextStudioContact,
    about: contextAbout,
    isLoading: isContextLoading,
    saveContent,
    resetToDefaults,
  } = useSiteContent();

  const [localStudioContact, setLocalStudioContact] = useState<StudioContactConfig>(() => ({
    ...defaultStudioContact,
    ...(contextStudioContact || {}),
  }));
  const [localAboutContent, setLocalAboutContent] = useState<AboutContentConfig>(() => ({
    ...defaultAboutContent,
    ...(contextAbout || {}),
  }));

  const safeAbout: AboutContentConfig = {
    ...defaultAboutContent,
    ...(localAboutContent || {}),
    pillars:
      (localAboutContent?.pillars && localAboutContent.pillars.length >= 6)
        ? localAboutContent.pillars
        : (defaultAboutContent.pillars || []),
  };

  const safeStudioContact: StudioContactConfig = {
    ...defaultStudioContact,
    ...(localStudioContact || {}),
  };

  // Authentication
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passkeyInput, setPasskeyInput] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Active Tab
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  // Collapsible Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

  // Local working copy of state for editing
  const [localHeroSlides, setLocalHeroSlides] = useState<HeroSlide[]>([]);
  const [localMaterials, setLocalMaterials] = useState<Material[]>([]);
  const [localSectors, setLocalSectors] = useState<ApplicationSector[]>([]);
  const [localJournalArticles, setLocalJournalArticles] = useState<JournalArticle[]>([]);
  const [selectedJournalSlug, setSelectedJournalSlug] = useState<string>('');
  const [isAddingJournal, setIsAddingJournal] = useState<boolean>(false);
  const [journalSearchQuery, setJournalSearchQuery] = useState<string>('');
  const [newJournalForm, setNewJournalForm] = useState({
    title: '',
    category: 'Material Knowledge',
    date: 'August 2026',
    readTime: '05 min read',
    author: 'Ace Spatial Research',
    summary: '',
    image: '/assets/material-macro.png',
    galleryImages: [] as string[],
    quote: '',
    content: 'Surfaces are more than horizontal boundaries; they are the active architectural planes that dictate light, acoustics, and human interaction.\n\nThrough continuous mineral formulation, spaces achieve unprecedented monolithic continuity without visible seams.',
    takeaways: 'Zero visible joint lines, Non-porous hygienic resilience, Monolithic architectural continuity',
  });

  // Selected items for editing
  const [selectedSlideIndex, setSelectedSlideIndex] = useState<number>(0);
  const [selectedMaterialSlug, setSelectedMaterialSlug] = useState<string>('');
  const [selectedSectorId, setSelectedSectorId] = useState<string>('residential');

  // Status message / toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');

  // Media Library state
  const [mediaAssets, setMediaAssets] = useState<string[]>([]);
  const [mediaFilter, setMediaFilter] = useState<string>('all');
  const [uploading, setUploading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Material filters
  const [materialSearchQuery, setMaterialSearchQuery] = useState<string>('');
  const [materialFamilyFilter, setMaterialFamilyFilter] = useState<string>('all');
  const [colorSearchQuery, setColorSearchQuery] = useState<string>('');

  // New item modal states
  const [isAddingMaterial, setIsAddingMaterial] = useState(false);
  const [isAddingColor, setIsAddingColor] = useState(false);
  const [isAddingSectorPhoto, setIsAddingSectorPhoto] = useState(false);

  // New item forms
  const initialMaterialForm = {
    name: '',
    code: '',
    collection: 'Architectural Solid',
    colorFamily: 'white' as Material['colorFamily'],
    pattern: 'solid' as Material['pattern'],
    type: 'mineral' as Material['type'],
    finish: 'Honed Satin Matte',
    colour: '',
    hexColor: '#f4f3ef',
    textureCss: 'linear-gradient(135deg, #f4f3ef 0%, rgba(20,23,19,0.06) 100%)',
    dimensions: '3660 mm × 760 mm',
    thicknessOptions: '12mm, 19mm',
    textureImage: '/images/images/app_residential_stonique_1.jpg',
    image: '/images/images/app_residential_stonique_1.jpg',
    inSituImage: '/images/images/app_residential_stonique_1.jpg',
    inSituImagesText: '/images/images/app_residential_stonique_1.jpg',
    applications: 'Kitchen Worktops, Wall Cladding, Bespoke Monoliths',
    lightTransmission: 'Low (6%)',
    fireRating: 'Class 1 / Class A (ASTM E84)',
    careGuide: 'Daily cleaning with damp microfibre cloth and mild neutral detergent.',
    description: '',
  };
  const [newMaterialForm, setNewMaterialForm] = useState(initialMaterialForm);

  const [newColorForm, setNewColorForm] = useState({
    name: '',
    code: '',
    hexColor: '#e5e4de',
    finish: 'Honed Matte',
    colorFamily: 'cream' as Material['colorFamily'],
    textureImage: '',
  });

  const [newSectorPhotoForm, setNewSectorPhotoForm] = useState({
    src: '',
    alt: '',
    caption: '',
    tag: 'Architectural Detail',
  });

  // Projects & Architectural Case Studies State
  const [localProjects, setLocalProjects] = useState<Project[]>([]);
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string>('');
  const [projectSearchQuery, setProjectSearchQuery] = useState<string>('');
  const [projectCategoryFilter, setProjectCategoryFilter] = useState<string>('all');
  const [isAddingProject, setIsAddingProject] = useState<boolean>(false);
  const initialProjectForm = {
    title: '',
    subtitle: '',
    category: 'residential' as Project['category'],
    location: '',
    year: '2024',
    architect: '',
    area: '',
    description: '',
    materialUsed: '',
    materialSlug: '',
    application: '',
    fabrication: '',
    image: '/images/images/app_residential_calacatta_greige_1.jpg',
    challenge: '',
    solution: '',
    specs: 'Surface Material: Calacatta Greige (12mm)\nEdge Profile: 45° Mitred Waterfall\nJoinery Type: Thermo-welded Matrix',
  };
  const [newProjectForm, setNewProjectForm] = useState(initialProjectForm);

  // Sector Material Gallery addition state
  const [newSectorMaterialSlug, setNewSectorMaterialSlug] = useState<string>('');
  const [newSectorMaterialFinish, setNewSectorMaterialFinish] = useState<string>('');

  // Sector Hygiene Standard addition state
  const [isAddingHygieneRow, setIsAddingHygieneRow] = useState<boolean>(false);
  const [newHygieneForm, setNewHygieneForm] = useState({
    feature: '',
    standard: '',
    benefit: '',
  });

  // Sector Element addition state
  const [newSectorElementText, setNewSectorElementText] = useState<string>('');

  // =========================================================================
  // ORDERS, INQUIRIES & DISPATCH SUBSCRIBERS STATE
  // =========================================================================
  const [orders, setOrders] = useState<SampleOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState<boolean>(false);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState<string>('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [inquiries, setInquiries] = useState<ProjectInquiry[]>([]);
  const [isLoadingInquiries, setIsLoadingInquiries] = useState<boolean>(false);
  const [inquiryFilter, setInquiryFilter] = useState<string>('all');
  const [inquirySearchQuery, setInquirySearchQuery] = useState<string>('');

  const [subscribers, setSubscribers] = useState<DispatchSubscriber[]>([]);
  const [isLoadingSubscribers, setIsLoadingSubscribers] = useState<boolean>(false);
  const [subscriberSearchQuery, setSubscriberSearchQuery] = useState<string>('');

  // Check existing server session auth (Cookie + Bearer fallback)
  useEffect(() => {
    const checkServerAuth = async () => {
      try {
        const token = typeof window !== 'undefined' ? sessionStorage.getItem('acespaces_admin_token') : null;
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch('/api/admin/auth', { headers });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setIsAuthenticated(true);
          }
        }
      } catch (err) {
        console.warn('Auth verification error:', err);
      }
    };
    checkServerAuth();
  }, []);

  // Sync context data to local editable state when loaded
  useEffect(() => {
    if (contextHeroSlides && contextHeroSlides.length > 0) {
      setLocalHeroSlides(contextHeroSlides);
    }
    if (contextMaterials && contextMaterials.length > 0) {
      setLocalMaterials(contextMaterials);
      setSelectedMaterialSlug(prev => prev || contextMaterials[0]?.slug || '');
    }
    if (contextSectors && contextSectors.length > 0) {
      setLocalSectors(contextSectors);
    }
    if (contextJournals && contextJournals.length > 0) {
      setLocalJournalArticles(contextJournals);
      setSelectedJournalSlug(prev => prev || contextJournals[0]?.slug || '');
    }
    if (contextProjects && contextProjects.length > 0) {
      setLocalProjects(contextProjects);
      setSelectedProjectSlug(prev => prev || contextProjects[0]?.slug || '');
    }
    if (contextStudioContact) {
      setLocalStudioContact(prev => ({
        ...defaultStudioContact,
        ...(prev || {}),
        ...contextStudioContact,
      }));
    }
    if (contextAbout) {
      setLocalAboutContent(prev => ({
        ...defaultAboutContent,
        ...(prev || {}),
        ...contextAbout,
      }));
    }
  }, [contextHeroSlides, contextMaterials, contextSectors, contextJournals, contextProjects, contextStudioContact, contextAbout]);

  // Load media assets
  const isValidImageSrc = (src?: string): src is string => {
    if (!src || typeof src !== 'string') return false;
    if (src.startsWith('#') || src.includes('gradient')) return false;
    return (src.startsWith('/') || src.startsWith('http') || src.startsWith('data:image/')) && (/\.(jpg|jpeg|png|webp|svg)/i.test(src) || src.startsWith('data:image/'));
  };

  const loadMedia = async () => {
    try {
      const res = await fetch('/api/admin/content');
      if (res.ok) {
        const data = await res.json();
        const found = new Set<string>();
        if (data.heroSlides) {
          data.heroSlides.forEach((s: HeroSlide) => {
            if (isValidImageSrc(s.image)) found.add(s.image);
          });
        }
        if (data.materials) {
          data.materials.forEach((m: Material) => {
            if (isValidImageSrc(m.image)) found.add(m.image);
            if (isValidImageSrc(m.textureImage)) found.add(m.textureImage);
            if (isValidImageSrc(m.inSituImage)) found.add(m.inSituImage);
            if (Array.isArray(m.inSituImages)) {
              m.inSituImages.forEach((img: string) => {
                if (isValidImageSrc(img)) found.add(img);
              });
            }
          });
        }
        if (data.projects) {
          data.projects.forEach((p: Project) => {
            if (isValidImageSrc(p.image)) found.add(p.image);
          });
        }
        if (data.journalArticles) {
          data.journalArticles.forEach((j: JournalArticle) => {
            if (isValidImageSrc(j.image)) found.add(j.image);
          });
        }
        if (data.about) {
          if (isValidImageSrc(data.about.familyPhotoUrl)) found.add(data.about.familyPhotoUrl);
          if (isValidImageSrc(data.about.workshopPhotoUrl)) found.add(data.about.workshopPhotoUrl);
        }
        if (data.applicationSectors) {
          data.applicationSectors.forEach((sec: ApplicationSector) => {
            if (sec.images) {
              sec.images.forEach((img: ApplicationImage) => {
                if (isValidImageSrc(img.src)) found.add(img.src);
              });
            }
          });
        }
        const defaults = [
          '/images/about/company-family.jpg',
          '/images/images/app_residential_calacatta_greige_1.jpg',
          '/images/images/app_residential_calacatta_greige_2.jpg',
          '/images/images/app_residential_stonecrest_smoke_1.jpg',
          '/images/images/app_commercial_bleached_nuwood.jpg',
          '/images/images/app_residential_artista_sage_1.jpg',
          '/images/images/app_residential_artista_mist_1.jpg',
          '/images/images/app_commercial_terrazzo_laguna.jpg',
          '/images/images/app_commercial_grinds_excavage.jpg',
          '/images/images/app_commercial_grinds_pebble_lane.jpg',
          '/images/images/coriansolidsurface-goldenonyx-application.jpg',
        ];
        defaults.forEach(d => found.add(d));
        setMediaAssets(Array.from(found));
      }
    } catch (err) {
      console.warn('Could not load media list:', err);
    }
  };

  useEffect(() => {
    loadMedia();
  }, []);

  // Toast handler
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Auth header helper supporting cookie and bearer fallback
  const getAuthHeaders = (): Record<string, string> => {
    const token = typeof window !== 'undefined' ? sessionStorage.getItem('acespaces_admin_token') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch orders, inquiries, and dispatch subscribers with cache-busting timestamp
  const fetchOrders = async (isSilent = false) => {
    if (!isSilent) setIsLoadingOrders(true);
    try {
      const res = await fetch(`/api/orders?_t=${Date.now()}`, {
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.orders) setOrders(data.orders);
      }
    } catch (err) {
      console.warn('Error loading orders:', err);
    } finally {
      if (!isSilent) setIsLoadingOrders(false);
    }
  };

  const fetchInquiries = async (isSilent = false) => {
    if (!isSilent) setIsLoadingInquiries(true);
    try {
      const res = await fetch(`/api/inquiries?_t=${Date.now()}`, {
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.inquiries) setInquiries(data.inquiries);
      }
    } catch (err) {
      console.warn('Error loading inquiries:', err);
    } finally {
      if (!isSilent) setIsLoadingInquiries(false);
    }
  };

  const fetchSubscribers = async (isSilent = false) => {
    if (!isSilent) setIsLoadingSubscribers(true);
    try {
      const res = await fetch(`/api/dispatch?_t=${Date.now()}`, {
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.subscribers) setSubscribers(data.subscribers);
      }
    } catch (err) {
      console.warn('Error loading subscribers:', err);
    } finally {
      if (!isSilent) setIsLoadingSubscribers(false);
    }
  };

  const fetchAllLeads = (isSilent = true) => {
    fetchOrders(isSilent);
    fetchInquiries(isSilent);
    fetchSubscribers(isSilent);
  };

  // TRUE Real-Time Sync: Immediate BroadcastChannel listener + cross-tab storage event + window focus + silent 30s fallback
  useEffect(() => {
    if (!isAuthenticated) return;

    // Initial load: show loading states
    fetchAllLeads(false);

    // 1. Cross-tab BroadcastChannel for sub-100ms instant silent updates
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        channel = new BroadcastChannel(REALTIME_CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (event.data?.type) {
            fetchAllLeads(true);
          }
        };
      }
    } catch (err) {
      console.debug('BroadcastChannel error:', err);
    }

    // 2. LocalStorage storage event fallback (silent)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'acespaces_realtime_event') {
        fetchAllLeads(true);
      }
    };
    window.addEventListener('storage', handleStorage);

    // 3. Instant silent re-fetch when admin tab gains focus or visibility
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchAllLeads(true);
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    // 4. Relaxed 30-second silent fallback loop for cross-device synchronization
    const interval = setInterval(() => {
      fetchAllLeads(true);
    }, 30000);

    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      clearInterval(interval);
    };
  }, [isAuthenticated]);

  const handleUpdateOrderStatus = async (id: string, status: OrderStatus, notes?: string) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ id, status, notes }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.order) {
          setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
          broadcastRealtimeEvent('ORDER_UPDATED', data.order);
          showToast(`✓ Order status updated to ${status.toUpperCase()}`, 'success');
        }
      }
    } catch {
      showToast('Failed to update order status', 'error');
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sample order record?')) return;
    try {
      const res = await fetch(`/api/orders?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== id));
        if (selectedOrderId === id) setSelectedOrderId(null);
        broadcastRealtimeEvent('ORDER_DELETED', { id });
        showToast('Sample order removed', 'info');
      }
    } catch {
      showToast('Failed to remove order', 'error');
    }
  };

  const handleUpdateInquiryStatus = async (id: string, status: InquiryStatus, notes?: string) => {
    try {
      const res = await fetch('/api/inquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ id, status, notes }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.inquiry) {
          setInquiries((prev) => prev.map((i) => (i.id === id ? data.inquiry : i)));
          broadcastRealtimeEvent('INQUIRY_UPDATED', data.inquiry);
          showToast(`✓ Inquiry status updated to ${status.toUpperCase()}`, 'success');
        }
      }
    } catch {
      showToast('Failed to update inquiry status', 'error');
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!confirm('Are you sure you want to delete this client enquiry?')) return;
    try {
      const res = await fetch(`/api/inquiries?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setInquiries((prev) => prev.filter((i) => i.id !== id));
        broadcastRealtimeEvent('INQUIRY_DELETED', { id });
        showToast('Enquiry removed', 'info');
      }
    } catch {
      showToast('Failed to remove enquiry', 'error');
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    if (!confirm('Remove subscriber from dispatch list?')) return;
    try {
      const res = await fetch(`/api/dispatch?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setSubscribers((prev) => prev.filter((s) => s.id !== id));
        broadcastRealtimeEvent('DISPATCH_DELETED', { id });
        showToast('Subscriber removed', 'info');
      }
    } catch {
      showToast('Failed to remove subscriber', 'error');
    }
  };

  const handleCopyCourierLabel = (order: SampleOrder) => {
    const label = `==============================
ACE SPACES — SPECIMEN DISPATCH
ORDER REF: ${order.orderNumber}
==============================
RECIPIENT: ${order.customer.name}
STUDIO / FIRM: ${order.customer.studio || 'N/A'}
DELIVERY ADDRESS:
${order.customer.address}
${order.customer.city} - ${order.customer.pincode}
CONTACT: ${order.customer.phone || 'N/A'} | ${order.customer.email}
PROJECT TYPOLOGY: ${order.customer.projectType}
------------------------------
SPECIMEN SAMPLES (${order.items.length}):
${order.items.map((it, idx) => `${idx + 1}. ${it.name} (${it.finish} - 100mm × 100mm)`).join('\n')}
==============================`;

    navigator.clipboard.writeText(label);
    showToast(`✓ Copied Courier Delivery Label for ${order.orderNumber}`, 'success');
  };

  const handleCopySpecimenList = (order: SampleOrder) => {
    const list = `ACE SPACES — SPECIMEN PICKING LIST
Order Ref: ${order.orderNumber}
Architect / Client: ${order.customer.name} (${order.customer.studio || 'Private'})
Total Specimens: ${order.items.length}
---------------------------------------------
${order.items.map((it, idx) => `[ ] ${idx + 1}. ${it.name} | Finish: ${it.finish || 'Honed'} | 100mm × 100mm`).join('\n')}
---------------------------------------------`;
    navigator.clipboard.writeText(list);
    showToast(`✓ Copied specimen pick list for Order #${order.orderNumber}`, 'success');
  };

  const handleCopyAllSubscriberEmails = () => {
    const emails = subscribers.map((s) => s.email).join(', ');
    navigator.clipboard.writeText(emails);
    showToast(`✓ Copied ${subscribers.length} subscriber emails to clipboard`, 'success');
  };

  const handleExportSubscribersCSV = () => {
    const rows = [
      ['Email', 'Source', 'Date Subscribed', 'Status'],
      ...subscribers.map((s) => [s.email, s.source, new Date(s.createdAt).toLocaleDateString(), s.status]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'dispatch_subscribers.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('✓ Exported dispatch_subscribers.csv', 'success');
  };

  const handleExportOrdersCSV = () => {
    const rows = [
      ['Order Ref', 'Date', 'Status', 'Client Name', 'Studio', 'Email', 'Phone', 'City', 'Pincode', 'Specimen Count', 'Materials'],
      ...orders.map((o) => [
        o.orderNumber,
        new Date(o.createdAt).toLocaleDateString(),
        o.status,
        `"${(o.customer?.name || '').replace(/"/g, '""')}"`,
        `"${(o.customer?.studio || '').replace(/"/g, '""')}"`,
        o.customer?.email || '',
        o.customer?.phone || '',
        `"${(o.customer?.city || '').replace(/"/g, '""')}"`,
        o.customer?.pincode || '',
        o.items?.length || 0,
        `"${(o.items || []).map(i => i.name).join('; ').replace(/"/g, '""')}"`,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `sample_orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('✓ Exported sample_orders.csv', 'success');
  };

  const handleExportInquiriesCSV = () => {
    const rows = [
      ['Inquiry Ref', 'Date', 'Status', 'Client Name', 'Email', 'Phone', 'Project Type', 'Message Preview'],
      ...inquiries.map((i) => [
        i.inquiryNumber || i.id,
        new Date(i.createdAt).toLocaleDateString(),
        i.status,
        `"${(i.name || '').replace(/"/g, '""')}"`,
        i.email || '',
        i.phone || '',
        `"${(i.projectType || '').replace(/"/g, '""')}"`,
        `"${(i.message || '').slice(0, 150).replace(/[\r\n]+/g, ' ').replace(/"/g, '""')}"`,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `project_inquiries_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('✓ Exported project_inquiries.csv', 'success');
  };

  // Server-side Auth submission
  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passkey: passkeyInput.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.token && typeof window !== 'undefined') {
          sessionStorage.setItem('acespaces_admin_token', data.token);
        }
        setIsAuthenticated(true);
        setPasskeyInput('');
        setAuthError('');
        showToast('✓ Studio Console authenticated via secure server session.', 'success');
      } else {
        setAuthError(data.error || 'Invalid studio passkey.');
      }
    } catch (err) {
      setAuthError('Connection error during authentication.');
    }
  };


  const handleLogout = async () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('acespaces_admin_token');
      }
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } catch (e) {}
    setIsAuthenticated(false);
    showToast('Signed out of Studio Console.', 'info');
  };

  // Core unified persistence helper that guarantees all content models are kept intact
  const handlePersistContent = async (overrides: Partial<SiteContent> = {}): Promise<boolean> => {
    const payload: Partial<SiteContent> = {
      heroSlides: localHeroSlides,
      materials: localMaterials,
      applicationSectors: localSectors,
      journalArticles: localJournalArticles,
      projects: localProjects,
      studioContact: localStudioContact,
      about: localAboutContent,
      ...overrides,
    };
    const success = await saveContent(payload);
    if (success) {
      loadMedia();
    }
    return success;
  };

  // Save changes to backend
  const handleSaveAll = async () => {
    const success = await handlePersistContent();
    if (success) {
      showToast('✓ All changes saved to custom-content.json & active on site!', 'success');
    } else {
      showToast('Error saving changes. Please check server log.', 'error');
    }
  };

  const handleSaveWhatsAppConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const success = await handlePersistContent({
      studioContact: localStudioContact,
    });
    if (success) {
      showToast('✓ WhatsApp Studio Configuration updated and live across site.', 'success');
    } else {
      showToast('Failed to save WhatsApp configuration.', 'error');
    }
  };

  // Reset to factory defaults
  const handleResetDefaults = async () => {
    if (window.confirm('Reset all content to factory architectural defaults? All custom additions will be cleared.')) {
      const success = await resetToDefaults();
      if (success) {
        showToast('✓ Factory architectural defaults restored.', 'info');
      } else {
        showToast('Error resetting defaults.', 'error');
      }
    }
  };

  // Direct image upload helper returning the uploaded asset URL
  const uploadImageFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      const adminToken = typeof window !== 'undefined' ? sessionStorage.getItem('acespaces_admin_token') : null;
      const headers: Record<string, string> = {};
      if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers,
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setMediaAssets(prev => [data.url, ...prev]);
        const storageLabel = data.storage === 'inline-base64' ? ' (Inline Cloud Data URL)' : ' (Local Storage)';
        showToast(`✓ Image uploaded successfully${storageLabel}: ${data.fileName || 'Asset'}`, 'success');
        return data.url;
      } else {
        showToast(`Upload failed: ${data.error || 'Unknown error'}`, 'error');
        return null;
      }
    } catch (err) {
      console.error('Upload error:', err);
      showToast('Network error during file upload.', 'error');
      return null;
    } finally {
      setUploading(false);
    }
  };

  // File upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadImageFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Clipboard copy
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast(`Copied to clipboard: ${text}`, 'info');
  };

  // Hero Slide Operations
  const updateSlideField = (index: number, field: keyof HeroSlide, value: any) => {
    setLocalHeroSlides(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addHeroSlide = () => {
    const newId = localHeroSlides.length > 0 ? Math.max(...localHeroSlides.map(s => s.id)) + 1 : 1;
    const newSlide: HeroSlide = {
      id: newId,
      image: '/images/images/app_residential_calacatta_greige_1.jpg',
      eyebrow: 'Architectural Specimen / New Addition',
      title: 'Crafted monolith,',
      subtitle: 'sculpted purity.',
      copy: 'Engineered solid surface architectural slab formulated for high-traffic environments and tactile refinement.',
      specimen: 'Coro / Specimen New',
      location: 'Studio Pavilion / Bengaluru',
    };
    setLocalHeroSlides(prev => [...prev, newSlide]);
    setSelectedSlideIndex(localHeroSlides.length);
    showToast('New hero slide added. Configure text and image below.', 'success');
  };

  const removeHeroSlide = (index: number) => {
    if (localHeroSlides.length <= 1) {
      showToast('At least one hero slide must remain.', 'error');
      return;
    }
    setLocalHeroSlides(prev => prev.filter((_, i) => i !== index));
    setSelectedSlideIndex(0);
    showToast('Hero slide removed.', 'info');
  };

  const moveHeroSlide = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= localHeroSlides.length) return;
    setLocalHeroSlides(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
    setSelectedSlideIndex(target);
  };

  // Materials Operations
  const selectedMaterial = localMaterials.find(m => m.slug === selectedMaterialSlug) || localMaterials[0];

  const updateMaterialField = (slug: string, field: keyof Material, value: any) => {
    setLocalMaterials(prev =>
      prev.map(m => (m.slug === slug ? { ...m, [field]: value } : m))
    );
  };

  const deleteMaterial = async (slug: string) => {
    if (window.confirm(`Delete material slab "${slug}"?`)) {
      const remaining = localMaterials.filter(m => m.slug !== slug);
      setLocalMaterials(remaining);
      if (remaining[0]) setSelectedMaterialSlug(remaining[0].slug);
      await handlePersistContent({
        materials: remaining,
      });
      showToast(`Material ${slug} deleted & updated live.`, 'info');
    }
  };

  // Create New Material Slab
  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMaterialForm.name.trim()) {
      showToast('Please provide a material slab name.', 'error');
      return;
    }

    // Generate unique slug
    let baseSlug = newMaterialForm.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!baseSlug) baseSlug = `material-${Date.now()}`;
    let slug = baseSlug;
    let counter = 1;
    while (localMaterials.some(m => m.slug === slug)) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const code = newMaterialForm.code.trim() || `AC-${Math.floor(1000 + Math.random() * 9000)}`;
    const applicationsArray = newMaterialForm.applications
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const thicknessArray = newMaterialForm.thicknessOptions
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const inSituArray = newMaterialForm.inSituImagesText
      ? newMaterialForm.inSituImagesText.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    const newMaterial: Material = {
      slug,
      name: newMaterialForm.name.trim(),
      code,
      collection: newMaterialForm.collection.trim() || 'Architectural Solid',
      colorFamily: newMaterialForm.colorFamily,
      pattern: newMaterialForm.pattern,
      type: newMaterialForm.type,
      finish: newMaterialForm.finish.trim() || 'Honed Satin Matte',
      colour: newMaterialForm.colour.trim() || newMaterialForm.name.trim(),
      hexColor: newMaterialForm.hexColor || '#f4f3ef',
      textureCss: newMaterialForm.textureCss.trim() || `linear-gradient(135deg, ${newMaterialForm.hexColor || '#f4f3ef'} 0%, rgba(20,23,19,0.06) 100%)`,
      textureImage: newMaterialForm.textureImage.trim() || '/images/images/app_residential_stonique_1.jpg',
      description: newMaterialForm.description.trim() || 'Engineered solid surface architectural slab with seamless thermoformable capability and non-porous hygiene performance.',
      swatch: 'one',
      image: newMaterialForm.image.trim() || '/images/images/app_residential_stonique_1.jpg',
      inSituImage: newMaterialForm.inSituImage.trim() || newMaterialForm.image.trim() || '/images/images/app_residential_stonique_1.jpg',
      inSituImages: inSituArray.length > 0 ? inSituArray : [newMaterialForm.image.trim() || '/images/images/app_residential_stonique_1.jpg'],
      applications: applicationsArray.length > 0 ? applicationsArray : ['Kitchen Worktops', 'Wall Cladding', 'Bespoke Monoliths'],
      thicknessOptions: thicknessArray.length > 0 ? thicknessArray : ['12mm', '19mm'],
      dimensions: newMaterialForm.dimensions.trim() || '3660 mm × 760 mm',
      lightTransmission: newMaterialForm.lightTransmission.trim() || 'Low (6%)',
      fireRating: newMaterialForm.fireRating.trim() || 'Class 1 / Class A (ASTM E84)',
      careGuide: newMaterialForm.careGuide.trim() || 'Daily cleaning with damp microfibre cloth and mild neutral detergent.',
    };

    const updated = [newMaterial, ...localMaterials];
    setLocalMaterials(updated);
    setSelectedMaterialSlug(newMaterial.slug);
    setIsAddingMaterial(false);
    setNewMaterialForm(initialMaterialForm);

    await handlePersistContent({
      materials: updated,
    });
    showToast(`✓ Material slab "${newMaterial.name}" (${newMaterial.code}) registered and live across site!`, 'success');
  };

  // Add Color Swatch
  const handleCreateColor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColorForm.name) {
      showToast('Please provide a colour name.', 'error');
      return;
    }
    const slug = newColorForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newMaterial: Material = {
      slug,
      name: newColorForm.name,
      code: newColorForm.code || `AC-${Math.floor(1000 + Math.random() * 9000)}`,
      collection: 'Architectural Solid',
      colorFamily: newColorForm.colorFamily,
      pattern: 'solid',
      type: 'mineral',
      finish: newColorForm.finish,
      colour: newColorForm.name,
      hexColor: newColorForm.hexColor,
      textureCss: `linear-gradient(135deg, ${newColorForm.hexColor || '#e5e4de'} 0%, rgba(20,23,19,0.06) 100%)`,
      textureImage: newColorForm.textureImage || '/materials/pattern_calacatta_greige.jpg',
      description: 'Bespoke architectural solid surface slab with seamless thermoformable capability.',
      swatch: newColorForm.textureImage || '/materials/pattern_calacatta_greige.jpg',
      image: newColorForm.textureImage || '/images/images/app_residential_calacatta_greige_1.jpg',
      inSituImage: newColorForm.textureImage || '/images/images/app_residential_calacatta_greige_1.jpg',
      inSituImages: [newColorForm.textureImage || '/images/images/app_residential_calacatta_greige_1.jpg'],
      applications: ['Countertops', 'Wall Cladding', 'Bespoke Monoliths'],
      thicknessOptions: ['12mm', '20mm'],
      dimensions: '3660 × 760 mm',
      lightTransmission: 'Opaque',
      fireRating: 'Class 1 (BS 476)',
      careGuide: 'Clean with mild architectural soap and microfiber cloth.',
    };
    const updated = [newMaterial, ...localMaterials];
    setLocalMaterials(updated);
    setSelectedMaterialSlug(newMaterial.slug);
    setIsAddingColor(false);
    await handlePersistContent({
      materials: updated,
    });
    showToast(`✓ Colour swatch "${newMaterial.name}" registered & live across site!`, 'success');
  };

  // Journal Essays Operations
  const selectedJournal = localJournalArticles.find(j => j.slug === selectedJournalSlug) || localJournalArticles[0];

  const updateJournalField = (slug: string, field: keyof JournalArticle, value: any) => {
    setLocalJournalArticles(prev =>
      prev.map(j => (j.slug === slug ? { ...j, [field]: value } : j))
    );
  };

  const handleCreateJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJournalForm.title) {
      showToast('Please provide an essay title.', 'error');
      return;
    }
    const slug = newJournalForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newArticle: JournalArticle = {
      slug: slug || `essay-${Date.now()}`,
      title: newJournalForm.title,
      category: newJournalForm.category,
      date: newJournalForm.date,
      readTime: newJournalForm.readTime,
      author: newJournalForm.author,
      summary: newJournalForm.summary || newJournalForm.title,
      imageClass: 'journal-one',
      image: newJournalForm.image || '/assets/material-macro.png',
      galleryImages: newJournalForm.galleryImages.length > 0 ? newJournalForm.galleryImages : undefined,
      quote: newJournalForm.quote || undefined,
      content: newJournalForm.content.split('\n\n').map(p => p.trim()).filter(Boolean),
      takeaways: newJournalForm.takeaways ? newJournalForm.takeaways.split(',').map(t => t.trim()).filter(Boolean) : undefined,
    };
    setLocalJournalArticles(prev => [newArticle, ...prev]);
    setSelectedJournalSlug(newArticle.slug);
    setIsAddingJournal(false);
    showToast(`✓ Journal essay "${newArticle.title}" created successfully!`, 'success');
  };

  const deleteJournalArticle = (slug: string) => {
    if (window.confirm(`Delete journal essay "${slug}"?`)) {
      setLocalJournalArticles(prev => prev.filter(j => j.slug !== slug));
      const remaining = localJournalArticles.filter(j => j.slug !== slug);
      if (remaining[0]) setSelectedJournalSlug(remaining[0].slug);
      showToast(`Journal essay "${slug}" deleted.`, 'info');
    }
  };

  const moveJournalArticle = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= localJournalArticles.length) return;
    setLocalJournalArticles(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  // Sector Photography Operations
  const selectedSector = localSectors.find(s => s.id === selectedSectorId) || localSectors[0];

  const updateSectorField = (id: string, field: keyof ApplicationSector, value: any) => {
    setLocalSectors(prev =>
      prev.map(s => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleAddSectorPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSectorPhotoForm.src) {
      showToast('Please provide an image URL for the sector photo.', 'error');
      return;
    }
    const newPhoto: ApplicationImage = {
      src: newSectorPhotoForm.src,
      alt: newSectorPhotoForm.alt || `${selectedSector?.title || 'Sector'} installation photography`,
      caption: newSectorPhotoForm.caption || 'Architectural surface application',
      tag: newSectorPhotoForm.tag || 'Application',
    };
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === selectedSectorId) {
          return {
            ...s,
            images: [...(s.images || []), newPhoto],
          };
        }
        return s;
      })
    );
    setIsAddingSectorPhoto(false);
    setNewSectorPhotoForm({ src: '', alt: '', caption: '', tag: 'Architectural Detail' });
    showToast(`✓ Photo added to ${selectedSector?.title || 'sector'} gallery.`, 'success');
  };

  const removeSectorPhoto = (sectorId: string, photoIndex: number) => {
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          return {
            ...s,
            images: s.images.filter((_, idx) => idx !== photoIndex),
          };
        }
        return s;
      })
    );
    showToast('Photo removed from sector gallery.', 'info');
  };

  // Sector Recommended Materials Operations (Powers Application Material Gallery)
  const addSectorRecommendedMaterial = (sectorId: string, slug: string, finish: string) => {
    const mat = localMaterials.find(m => m.slug === slug);
    if (!mat) {
      showToast('Please select an active material from the list.', 'error');
      return;
    }
    const finishLabel = finish.trim() || mat.finish || 'Architectural Spec';
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          const current = s.recommendedMaterials || [];
          if (current.some(m => m.slug === slug)) {
            showToast(`"${mat.name}" is already included in this sector gallery.`, 'info');
            return s;
          }
          return {
            ...s,
            recommendedMaterials: [...current, { name: mat.name, slug, finish: finishLabel }],
          };
        }
        return s;
      })
    );
    setNewSectorMaterialSlug('');
    setNewSectorMaterialFinish('');
    showToast(`✓ Added "${mat.name}" to ${selectedSector?.title || 'sector'} material gallery.`, 'success');
  };

  const removeSectorRecommendedMaterial = (sectorId: string, slug: string) => {
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          return {
            ...s,
            recommendedMaterials: (s.recommendedMaterials || []).filter(m => m.slug !== slug),
          };
        }
        return s;
      })
    );
    showToast('Material removed from sector gallery.', 'info');
  };

  const updateSectorRecommendedMaterialFinish = (sectorId: string, slug: string, finish: string) => {
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          return {
            ...s,
            recommendedMaterials: (s.recommendedMaterials || []).map(m =>
              m.slug === slug ? { ...m, finish } : m
            ),
          };
        }
        return s;
      })
    );
  };

  // Sector Hygiene & Performance Compliance Testing Operations
  const addSectorHygieneRow = (sectorId: string, feature: string, standard: string, benefit: string) => {
    if (!feature.trim() || !standard.trim()) {
      showToast('Please provide both Feature and Test Standard.', 'error');
      return;
    }
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          return {
            ...s,
            hygieneAndPerformance: [
              ...(s.hygieneAndPerformance || []),
              { feature: feature.trim(), standard: standard.trim(), benefit: benefit.trim() },
            ],
          };
        }
        return s;
      })
    );
    setIsAddingHygieneRow(false);
    setNewHygieneForm({ feature: '', standard: '', benefit: '' });
    showToast('✓ Added compliance test row to sector table.', 'success');
  };

  const removeSectorHygieneRow = (sectorId: string, index: number) => {
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          return {
            ...s,
            hygieneAndPerformance: (s.hygieneAndPerformance || []).filter((_, idx) => idx !== index),
          };
        }
        return s;
      })
    );
    showToast('Removed hygiene test row.', 'info');
  };

  const updateSectorHygieneRow = (sectorId: string, index: number, field: 'feature' | 'standard' | 'benefit', value: string) => {
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          const updated = [...(s.hygieneAndPerformance || [])];
          if (updated[index]) {
            updated[index] = { ...updated[index], [field]: value };
          }
          return { ...s, hygieneAndPerformance: updated };
        }
        return s;
      })
    );
  };

  // Sector Architectural Elements Operations
  const addSectorElement = (sectorId: string, elementText: string) => {
    if (!elementText.trim()) return;
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          return {
            ...s,
            elements: [...(s.elements || []), elementText.trim()],
          };
        }
        return s;
      })
    );
    setNewSectorElementText('');
    showToast('✓ Added architectural element.', 'success');
  };

  const removeSectorElement = (sectorId: string, index: number) => {
    setLocalSectors(prev =>
      prev.map(s => {
        if (s.id === sectorId) {
          return {
            ...s,
            elements: (s.elements || []).filter((_, idx) => idx !== index),
          };
        }
        return s;
      })
    );
    showToast('Removed element.', 'info');
  };

  // =========================================================================
  // PROJECTS & ARCHITECTURAL CASE STUDIES OPERATIONS
  // =========================================================================
  const selectedProject = localProjects.find(p => p.slug === selectedProjectSlug) || localProjects[0];

  const updateProjectField = (slug: string, field: keyof Project, value: any) => {
    setLocalProjects(prev =>
      prev.map(p => (p.slug === slug ? { ...p, [field]: value } : p))
    );
  };

  const deleteProject = async (slug: string) => {
    if (window.confirm(`Delete architectural case study "${slug}"?`)) {
      const remaining = localProjects.filter(p => p.slug !== slug);
      setLocalProjects(remaining);
      if (remaining[0]) setSelectedProjectSlug(remaining[0].slug);
      await handlePersistContent({
        projects: remaining,
      });
      showToast(`Case study "${slug}" deleted & updated live.`, 'info');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectForm.title.trim()) {
      showToast('Please provide a project title.', 'error');
      return;
    }
    const slug = newProjectForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `project-${Date.now()}`;
    const specsArray = newProjectForm.specs
      .split('\n')
      .map(line => {
        const parts = line.split(':');
        if (parts.length >= 2) {
          return { label: parts[0].trim(), value: parts.slice(1).join(':').trim() };
        }
        return null;
      })
      .filter(Boolean) as { label: string; value: string }[];

    const newProj: Project = {
      slug,
      title: newProjectForm.title.trim(),
      subtitle: newProjectForm.subtitle.trim() || 'Architectural Case Study',
      category: newProjectForm.category,
      location: newProjectForm.location.trim() || 'India',
      year: newProjectForm.year.trim() || '2024',
      architect: newProjectForm.architect.trim() || 'Ace Spaces Collaboration',
      area: newProjectForm.area.trim() || 'Bespoke Pavilion',
      description: newProjectForm.description.trim() || 'Selected architectural case study showcasing custom mineral surface fabrication.',
      materialUsed: newProjectForm.materialUsed.trim() || 'Calacatta Greige',
      materialSlug: newProjectForm.materialSlug.trim() || 'calacatta-greige',
      application: newProjectForm.application.trim() || 'Monolithic Island & Wall Cladding',
      fabrication: newProjectForm.fabrication.trim() || 'Seamless Inconspicuous Jointing & Thermoforming',
      image: newProjectForm.image.trim() || '/images/images/app_residential_calacatta_greige_1.jpg',
      challenge: newProjectForm.challenge.trim() || 'Achieving monolithic architectural continuity with zero visible seams.',
      solution: newProjectForm.solution.trim() || 'Engineered workshop pre-assembly with laser templating and color-matched adhesive curing.',
      specs: specsArray.length > 0 ? specsArray : [
        { label: 'Surface Material', value: 'Ace Spaces Solid Surface' },
        { label: 'Joinery Type', value: 'Thermo-welded Matrix' },
      ],
    };

    const updated = [newProj, ...localProjects];
    setLocalProjects(updated);
    setSelectedProjectSlug(newProj.slug);
    setIsAddingProject(false);
    setNewProjectForm(initialProjectForm);

    await handlePersistContent({
      projects: updated,
    });
    showToast(`✓ Project case study "${newProj.title}" registered & live on /projects!`, 'success');
  };

  // =========================================================================
  // ABOUT PAGE & STUDIO STORY OPERATIONS
  // =========================================================================
  const updateAboutField = <K extends keyof AboutContentConfig>(field: K, value: AboutContentConfig[K]) => {
    setLocalAboutContent(prev => ({
      ...defaultAboutContent,
      ...(prev || {}),
      [field]: value,
    }));
  };

  const updateAboutPillar = (index: number, field: keyof AboutPhilosophyPillar, value: string) => {
    setLocalAboutContent(prev => {
      const base = { ...defaultAboutContent, ...(prev || {}) };
      const currentPillars = base.pillars && base.pillars.length >= 6 ? [...base.pillars] : [...(defaultAboutContent.pillars || [])];
      if (currentPillars[index]) {
        currentPillars[index] = {
          ...currentPillars[index],
          [field]: value,
        };
      }
      return {
        ...base,
        pillars: currentPillars,
      };
    });
  };

  const handleSaveAbout = async () => {
    const success = await handlePersistContent({ about: safeAbout });
    if (success) {
      showToast('✓ Studio Story & About Page updated & live on /about!', 'success');
    } else {
      showToast('Error saving Studio Story.', 'error');
    }
  };

  const updateProjectSpec = (slug: string, index: number, field: 'label' | 'value', value: string) => {
    setLocalProjects(prev =>
      prev.map(p => {
        if (p.slug === slug) {
          const copy = [...p.specs];
          if (copy[index]) {
            copy[index] = { ...copy[index], [field]: value };
          }
          return { ...p, specs: copy };
        }
        return p;
      })
    );
  };

  const addProjectSpecRow = (slug: string) => {
    setLocalProjects(prev =>
      prev.map(p => {
        if (p.slug === slug) {
          return {
            ...p,
            specs: [...p.specs, { label: 'Specification', value: 'Value' }],
          };
        }
        return p;
      })
    );
  };

  const removeProjectSpecRow = (slug: string, index: number) => {
    setLocalProjects(prev =>
      prev.map(p => {
        if (p.slug === slug) {
          return {
            ...p,
            specs: p.specs.filter((_, idx) => idx !== index),
          };
        }
        return p;
      })
    );
  };

  // -------------------------------------------------------------
  // Render Gate Lock if not authenticated
  // -------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#faf9f5',
        color: '#1e211d',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: "'Urbanist', -apple-system, sans-serif",
      }}>
        <div style={{
          maxWidth: '460px',
          width: '100%',
          background: '#ffffff',
          border: '1px solid rgba(30, 33, 29, 0.1)',
          borderRadius: '16px',
          padding: '44px 38px',
          boxShadow: '0 24px 60px rgba(30, 33, 29, 0.06)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: '#1e211d',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: "'Urbanist', sans-serif",
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              flexShrink: 0,
            }}>A</div>
            <div>
              <div style={{ fontFamily: "'Urbanist', sans-serif", fontSize: '10px', letterSpacing: '0.14em', color: '#6f786d', textTransform: 'uppercase', fontWeight: 600 }}>
                Ace Spaces India · Atelier
              </div>
              <div style={{ fontFamily: "'Urbanist', sans-serif", fontSize: '20px', fontWeight: 600, color: '#1e211d', letterSpacing: '-0.01em' }}>
                Studio Administration
              </div>
            </div>
          </div>

          <p style={{ fontFamily: "'Urbanist', sans-serif", fontSize: '13px', lineHeight: '1.6', color: '#4a5249', marginBottom: '26px' }}>
            Management console for architectural curators to manage material swatches, hero imagery, project briefs, client sample trays, and spatial catalog assets.
          </p>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontFamily: "'Urbanist', sans-serif", fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#1e211d', fontWeight: 600, marginBottom: '6px' }}>
                Studio Passkey
              </label>
              <input
                type="password"
                value={passkeyInput}
                onChange={e => setPasskeyInput(e.target.value)}
                placeholder="Enter studio passkey"
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  background: '#faf9f5',
                  border: '1px solid rgba(30, 33, 29, 0.18)',
                  borderRadius: '10px',
                  color: '#1e211d',
                  fontFamily: "'Urbanist', sans-serif",
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'border-color 0.2s ease',
                }}
              />
            </div>

            {authError && (
              <div style={{ fontFamily: "'Urbanist', sans-serif", fontSize: '12px', color: '#c53030', fontWeight: 500 }}>
                {authError}
              </div>
            )}

            <button
              type="submit"
              style={{
                width: '100%',
                padding: '14px',
                background: '#1e211d',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                fontFamily: "'Urbanist', sans-serif",
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                marginTop: '4px',
                boxShadow: '0 4px 14px rgba(30, 33, 29, 0.16)',
                transition: 'all 0.2s ease',
              }}
            >
              Enter Studio Console →
            </button>
          </form>

          <div style={{ marginTop: '28px', borderTop: '1px solid rgba(30, 33, 29, 0.08)', paddingTop: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link href="/" style={{ fontFamily: "'Urbanist', sans-serif", fontSize: '11px', color: '#6f786d', textDecoration: 'none', fontWeight: 500 }}>
              ← Return to Ace Spaces
            </Link>
            <span style={{ fontFamily: "'Urbanist', sans-serif", fontSize: '11px', color: '#9ca59b' }}>
              v2.4 Production
            </span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // Render Full Admin Console
  // -------------------------------------------------------------
  return (
    <div className="admin-console-root" style={{
      minHeight: '100vh',
      background: '#faf9f5',
      color: '#1e211d',
      fontFamily: "'Urbanist', -apple-system, sans-serif",
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Floating Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 9999,
          background: toastType === 'error' ? '#a83232' : toastType === 'success' ? '#224528' : '#1a1d19',
          color: '#ffffff',
          padding: '12px 20px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
          fontFamily: 'Urbanist, sans-serif',
          fontSize: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          border: '1px solid rgba(255,255,255,0.2)',
        }}>
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            style={{ background: 'transparent', border: 'none', color: '#ffffff', cursor: 'pointer', fontSize: '14px' }}
          >
            ×
          </button>
        </div>
      )}

      {/* Top Console Bar */}
      <header className="admin-header" style={{
        background: '#1a1d19',
        color: '#e9e8e2',
        padding: '16px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {/* Collapsible Sidebar Toggle Button */}
          <button
            onClick={() => setIsSidebarOpen(prev => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 12px',
              background: isSidebarOpen ? 'rgba(255,255,255,0.08)' : '#e9e8e2',
              color: isSidebarOpen ? '#c2cdc2' : '#1a1d19',
              border: '1px solid rgba(255,255,255,0.25)',
              fontFamily: 'Urbanist, sans-serif',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            title={isSidebarOpen ? 'Collapse Navigation Sidebar' : 'Open Navigation Sidebar'}
          >
            <span style={{ fontSize: '12px' }}>{isSidebarOpen ? '◀' : '☰'}</span>
            <span>{isSidebarOpen ? 'HIDE SIDEBAR' : 'OPEN SIDEBAR'}</span>
          </button>

          <Link href="/" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{
              width: '28px',
              height: '28px',
              border: '1px solid rgba(255,255,255,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--serif, serif)',
              fontSize: '16px',
            }}>A</span>
            <div style={{ lineHeight: 1.1 }}>
              <strong style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', letterSpacing: '0.15em' }}>ACE SPACES</strong>
              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#9ca59b', letterSpacing: '0.1em' }}>STUDIO CONSOLE · CMS</div>
            </div>
          </Link>
          <div style={{ height: '24px', width: '1px', background: 'rgba(255,255,255,0.15)' }} />
          <span style={{
            fontFamily: 'Urbanist, sans-serif',
            fontSize: '10px',
            color: '#73c991',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#73c991' }}></span>
            Database Live · Dynamic Sync Active
          </span>
        </div>

        <div className="admin-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={handleResetDefaults}
            style={{
              padding: '8px 16px',
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px',
              color: '#c2cdc2',
              fontFamily: 'Urbanist, sans-serif',
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              cursor: 'pointer',
              transition: 'all 0.18s ease',
            }}
          >
            Reset Defaults
          </button>
          <button
            onClick={handleSaveAll}
            disabled={isContextLoading}
            style={{
              padding: '9px 20px',
              background: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              color: '#1e211d',
              fontFamily: 'Urbanist, sans-serif',
              fontSize: '11px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              cursor: isContextLoading ? 'wait' : 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
              transition: 'all 0.18s ease',
            }}
          >
            {isContextLoading ? 'Saving...' : 'Save All Changes ✓'}
          </button>
          <Link
            href="/"
            target="_blank"
            style={{
              padding: '8px 16px',
              background: '#2c302a',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '8px',
              color: '#fff',
              fontFamily: 'Urbanist, sans-serif',
              fontSize: '11px',
              textDecoration: 'none',
              letterSpacing: '0.06em',
              display: 'inline-flex',
              alignItems: 'center',
              transition: 'all 0.18s ease',
            }}
          >
            View Live Site ↗
          </Link>
          <button
            onClick={handleLogout}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#8c968c',
              fontFamily: 'Urbanist, sans-serif',
              fontSize: '10px',
              cursor: 'pointer',
              marginLeft: '8px',
            }}
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Admin Layout: Collapsible Sidebar + Workspace */}
      <div style={{ display: 'flex', flex: 1, minHeight: 'calc(100vh - 110px)', position: 'relative' }}>
        {/* Collapsible Sidebar Navigation */}
        <aside
          style={{
            width: isSidebarOpen ? '280px' : '0px',
            minWidth: isSidebarOpen ? '280px' : '0px',
            maxWidth: isSidebarOpen ? '280px' : '0px',
            background: '#151814',
            borderRight: isSidebarOpen ? '1px solid rgba(255,255,255,0.1)' : 'none',
            overflow: 'hidden',
            transition: 'width 0.28s cubic-bezier(0.16, 1, 0.3, 1), min-width 0.28s cubic-bezier(0.16, 1, 0.3, 1), max-width 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 40,
            flexShrink: 0,
          }}
        >
          <div style={{ width: '280px', display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Sidebar Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#73c991', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  STUDIO CONSOLE
                </div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#e9e8e2', fontWeight: 600, letterSpacing: '0.08em' }}>
                  NAVIGATION MATRIX
                </div>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: '#9ca59b',
                  cursor: 'pointer',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '11px',
                  padding: '4px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
                title="Collapse Sidebar"
              >
                <span>✕</span>
                <span style={{ fontSize: '9px' }}>CLOSE</span>
              </button>
            </div>

            {/* Sidebar Navigation Items */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {/* Category 1 */}
              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#6d746d', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '8px 12px 4px 12px' }}>
                Foundry Curation & Assets
              </div>
              {[
                { key: 'overview', num: '01', title: 'Overview Matrix' },
                { key: 'hero', num: '02', title: 'Hero Slider & Images' },
                { key: 'materials', num: '03', title: 'Materials & Colours Catalog', count: localMaterials.length },
                { key: 'applications', num: '04', title: 'Applications & Typologies' },
                { key: 'projects', num: '05', title: 'Projects & Case Studies', count: localProjects.length, badgeColor: '#68b5e8' },
                { key: 'journal', num: '06', title: 'Journal & Essays' },
                { key: 'about', num: '07', title: 'Studio Story & Family Photo' },
                { key: 'media', num: '08', title: 'Media Asset Library' },
              ].map((item) => {
                const isActive = activeTab === item.key || (item.key === 'materials' && activeTab === 'colors');
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key as TabKey)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                      padding: '10px 14px',
                      background: isActive ? 'rgba(255,255,255,0.12)' : 'transparent',
                      border: 'none',
                      borderLeft: isActive ? '3px solid #73c991' : '3px solid transparent',
                      color: isActive ? '#ffffff' : '#9ca59b',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      fontWeight: isActive ? 600 : 400,
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span style={{ color: isActive ? '#73c991' : '#596059', fontSize: '10px', width: '18px' }}>
                      {item.num}
                    </span>
                    <span style={{ flex: 1 }}>{item.title}</span>
                    {item.count !== undefined && item.count > 0 && (
                      <span
                        style={{
                          background: item.badgeColor || '#73c991',
                          color: '#1a1d19',
                          fontSize: '9px',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '10px',
                        }}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Category 2 */}
              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#6d746d', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '16px 12px 4px 12px' }}>
                Real-Time Leads & Stream
              </div>
              {[
                {
                  key: 'orders',
                  num: '10',
                  title: 'Sample Orders',
                  count: orders.filter((o) => o.status === 'submitted' || o.status === 'in-progress').length,
                  badgeColor: '#e5a93b',
                },
                {
                  key: 'inquiries',
                  num: '11',
                  title: 'Enquiries',
                  count: inquiries.filter((i) => i.status === 'new').length,
                  badgeColor: '#73c991',
                },
                {
                  key: 'dispatch',
                  num: '12',
                  title: 'Dispatch Journal',
                  count: subscribers.length,
                  badgeColor: '#6da5c0',
                },
              ].map((item) => {
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key as TabKey)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                      padding: '10px 14px',
                      background: isActive ? 'rgba(255,255,255,0.12)' : 'transparent',
                      border: 'none',
                      borderLeft: isActive ? '3px solid #73c991' : '3px solid transparent',
                      color: isActive ? '#ffffff' : '#9ca59b',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      fontWeight: isActive ? 600 : 400,
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span style={{ color: isActive ? '#73c991' : '#596059', fontSize: '10px', width: '18px' }}>
                      {item.num}
                    </span>
                    <span style={{ flex: 1 }}>{item.title}</span>
                    {item.count > 0 && (
                      <span
                        style={{
                          background: item.badgeColor,
                          color: '#1a1d19',
                          fontSize: '9px',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '10px',
                        }}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Sidebar Footer */}
            <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.08)', background: '#111410' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#73c991' }} />
                <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#73c991' }}>
                  Live Data Stream Synced
                </span>
              </div>
              <Link
                href="/"
                target="_blank"
                style={{
                  display: 'block',
                  color: '#9ca59b',
                  textDecoration: 'none',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '10px',
                  letterSpacing: '0.05em',
                }}
              >
                View Live Site ↗
              </Link>
            </div>
          </div>
        </aside>

        {/* Floating Reopen Button when Sidebar is Collapsed */}
        {!isSidebarOpen && (
          <button
            onClick={() => setIsSidebarOpen(true)}
            style={{
              position: 'fixed',
              left: '16px',
              bottom: '24px',
              zIndex: 90,
              background: '#1a1d19',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.25)',
              padding: '10px 16px',
              fontFamily: 'Urbanist, sans-serif',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.08em',
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
            title="Open Console Sidebar Navigation"
          >
            <span>☰</span>
            <span>OPEN SIDEBAR</span>
          </button>
        )}

        {/* Main Content Workspace */}
        <main style={{ flex: 1, minWidth: 0, padding: '32px 32px', maxWidth: '1440px', width: '100%', margin: '0 auto', overflowY: 'auto' }}>
        {/* =========================================================================
            TAB 1: OVERVIEW
        ========================================================================= */}
        {activeTab === 'overview' && (
          <div>
            <div style={{ marginBottom: '28px' }}>
              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Studio Dashboard · Live Content Matrix
              </div>
              <h1 style={{ fontFamily: 'var(--serif, serif)', fontSize: '28px', fontWeight: 400, marginTop: '4px', margin: 0 }}>
                Ace Spaces Architectural Content System
              </h1>
              <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#596059', maxWidth: '720px', lineHeight: 1.6, marginTop: '8px' }}>
                Control the raw material catalog, Corian-style colour swatches, landing page hero carousels, and architectural case study photography in real-time.
              </p>
            </div>

            {/* Quick Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
              {[
                { title: 'Sample Orders', count: orders.length, desc: `${orders.filter(o => o.status === 'submitted').length} new submitted`, tab: 'orders' },
                { title: 'Client Enquiries', count: inquiries.length, desc: `${inquiries.filter(i => i.status === 'new').length} new consultations`, tab: 'inquiries' },
                { title: '3D Configurator Quotes', count: inquiries.filter(i => i.projectType?.includes('3D Configurator')).length, desc: 'Interactive WebGL briefs', tab: 'inquiries' },
                { title: 'Dispatch Readers', count: subscribers.length, desc: `${subscribers.filter(s => s.status === 'active').length} active subscribers`, tab: 'dispatch' },
                { title: 'Hero Slides', count: localHeroSlides.length, desc: 'Active carousel sequences', tab: 'hero' },
                { title: 'Materials & Colours Catalog', count: localMaterials.length, desc: 'Curated slabs, tones & swatches', tab: 'materials' },
                { title: 'Application Sectors', count: localSectors.length, desc: 'Hospitals, residential, retail, etc.', tab: 'applications' },
                { title: 'Case Studies & Projects', count: localProjects.length, desc: 'Selected architectural work', tab: 'projects' },
                { title: 'Journal Essays', count: localJournalArticles.length, desc: 'Architectural research & essays', tab: 'journal' },
                { title: 'Studio Story & Lineage', count: 1, desc: 'Family photo & 6 philosophy pillars', tab: 'about' },
                { title: 'Media Assets', count: mediaAssets.length, desc: 'Architectural images in storage', tab: 'media' },
              ].map(stat => (
                <div
                  key={stat.title}
                  onClick={() => setActiveTab(stat.tab as TabKey)}
                  style={{
                    background: '#ffffff',
                    padding: '22px 20px',
                    border: '1px solid rgba(30, 33, 29, 0.08)',
                    borderRadius: '14px',
                    boxShadow: '0 2px 8px rgba(30, 33, 29, 0.03)',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                  }}
                >
                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    {stat.title}
                  </div>
                  <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '36px', margin: '8px 0 4px 0' }}>
                    {stat.count}
                  </div>
                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#889088' }}>
                    {stat.desc} →
                  </div>
                </div>
              ))}
            </div>

            {/* Direct WhatsApp Studio Configuration Card */}
            <div style={{ background: '#ffffff', padding: '24px 28px', border: '1px solid rgba(30, 33, 29, 0.08)', marginBottom: '24px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(30, 33, 29, 0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#25D366', display: 'inline-block' }} />
                    <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#168a3e', fontWeight: 600 }}>
                      Live Architectural WhatsApp Advisory
                    </span>
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 500, margin: 0 }}>
                    Studio WhatsApp Desk & Specifier Hotline
                  </h3>
                  <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#6c746c', margin: '4px 0 0 0' }}>
                    Configures the direct contact number powering the top navbar button, mobile drawer card, home page enquiry desk, and floating concierge widget.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <a
                    href={generateWhatsAppUrl(safeStudioContact.whatsappNumber, safeStudioContact.whatsappDefaultMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: 'rgba(37, 211, 102, 0.12)',
                      border: '1px solid rgba(37, 211, 102, 0.4)',
                      color: '#0e2b15',
                      padding: '8px 14px',
                      borderRadius: '3px',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      fontWeight: 600,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    Test WhatsApp Link ↗
                  </a>
                  <button
                    type="button"
                    onClick={handleSaveWhatsAppConfig}
                    className="button button-dark"
                    style={{ padding: '8px 16px', fontSize: '11px', cursor: 'pointer' }}
                  >
                    Save Configuration ↗
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#6c746c', marginBottom: '6px' }}>
                    WhatsApp Phone Number (with Country Code)
                  </label>
                  <input
                    type="text"
                    value={safeStudioContact.whatsappNumber || ''}
                    onChange={(e) => setLocalStudioContact(prev => ({ ...defaultStudioContact, ...(prev || {}), whatsappNumber: e.target.value }))}
                    placeholder="+91 98450 12345"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: '1px solid #d4d8d4',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '12px',
                    }}
                  />
                  <small style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#889088' }}>
                    E.g., +91 98450 12345 (digits are automatically cleaned for wa.me)
                  </small>
                </div>

                <div>
                  <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#6c746c', marginBottom: '6px' }}>
                    Display Label in Studio UI
                  </label>
                  <input
                    type="text"
                    value={safeStudioContact.whatsappDisplay || ''}
                    onChange={(e) => setLocalStudioContact(prev => ({ ...defaultStudioContact, ...(prev || {}), whatsappDisplay: e.target.value }))}
                    placeholder="+91 98450 12345"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: '1px solid #d4d8d4',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '12px',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#6c746c', marginBottom: '6px' }}>
                    Studio Status Badge Note
                  </label>
                  <input
                    type="text"
                    value={safeStudioContact.availabilityStatus || ''}
                    onChange={(e) => setLocalStudioContact(prev => ({ ...defaultStudioContact, ...(prev || {}), availabilityStatus: e.target.value }))}
                    placeholder="Studio Online · Material Advisory"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: '1px solid #d4d8d4',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '12px',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginTop: '16px' }}>
                <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#6c746c', marginBottom: '6px' }}>
                  Default Opening Greeting (Pre-filled in client WhatsApp chat)
                </label>
                <input
                  type="text"
                  value={safeStudioContact.whatsappDefaultMessage || ''}
                  onChange={(e) => setLocalStudioContact(prev => ({ ...defaultStudioContact, ...(prev || {}), whatsappDefaultMessage: e.target.value }))}
                  placeholder="Hello Ace Spaces Studio, I would like to consult on material specification for an upcoming project."
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d4d8d4',
                    fontFamily: 'Manrope, sans-serif',
                    fontSize: '12px',
                  }}
                />
              </div>
            </div>

            {/* System Status and Documentation */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                <h3 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 16px 0' }}>
                  Data Persistence & File Status
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#6c746c' }}>Storage Path:</span>
                    <span>data/custom-content.json</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#6c746c' }}>Uploads Directory:</span>
                    <span>public/assets/uploads/</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#6c746c' }}>Client Cache Provider:</span>
                    <span style={{ color: '#2e7d32' }}>SiteContentProvider (Active)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#6c746c' }}>Public Hosting:</span>
                    <span>https://acespacesindia.vercel.app</span>
                  </div>
                </div>
              </div>

              <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                <h3 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 16px 0' }}>
                  Quick Action Tasks
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button
                    onClick={() => { setActiveTab('hero'); addHeroSlide(); }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.08)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    + Add New Slide to Homepage Hero Carousel
                  </button>
                  <button
                    onClick={() => { setActiveTab('materials'); setIsAddingMaterial(true); }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.08)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    + Register New Material Slab / Colour Swatch
                  </button>
                  <button
                    onClick={() => { setActiveTab('projects'); setIsAddingProject(true); }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.08)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    + Document New Architectural Project Case Study
                  </button>
                  <button
                    onClick={() => { setActiveTab('journal'); setIsAddingJournal(true); }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.08)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    + Publish New Architectural Journal Essay
                  </button>
                  <button
                    onClick={() => { setActiveTab('about'); }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.08)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    + Update Company Family Photo & Studio Story
                  </button>
                  <button
                    onClick={() => { setActiveTab('media'); }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.08)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    ↑ Upload High-Res Photography to Asset Library
                  </button>
                </div>
              </div>
            </div>

            {/* Real-Time Specifier Dispatch Signups Stream */}
            <div style={{ background: '#ffffff', padding: '24px 28px', border: '1px solid rgba(0,0,0,0.08)', marginTop: '24px', borderRadius: '2px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2e7d32', display: 'inline-block' }} />
                    <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#2e7d32', fontWeight: 600 }}>
                      Live Footer Dispatch Subscribers
                    </span>
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 500, margin: 0 }}>
                    Latest Newsletter &amp; Monograph Signups ({subscribers.length})
                  </h3>
                  <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#6d746d', margin: '4px 0 0 0' }}>
                    Emails submitted via the footer &quot;Specifier Dispatch &amp; Formulation Monographs&quot; form across the site.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <button
                    onClick={() => setActiveTab('dispatch')}
                    style={{
                      padding: '8px 16px',
                      background: '#1a1d19',
                      color: '#ffffff',
                      border: 'none',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    View All Subscribers ({subscribers.length}) →
                  </button>
                  <button
                    onClick={() => fetchSubscribers()}
                    style={{
                      padding: '8px 14px',
                      background: '#ffffff',
                      border: '1px solid rgba(0,0,0,0.15)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    ↻ Refresh
                  </button>
                </div>
              </div>

              {subscribers.length === 0 ? (
                <div style={{ padding: '24px', background: '#faf9f5', border: '1px dashed rgba(0,0,0,0.15)', textAlign: 'center', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#788078' }}>
                  No newsletter subscribers yet. Enter an email in the website footer to see it appear here instantly in real time.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                    <thead>
                      <tr style={{ background: '#f5f4ee', borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
                        <th style={{ padding: '10px 14px', color: '#788078', fontWeight: 500, width: '40px' }}>#</th>
                        <th style={{ padding: '10px 14px', color: '#788078', fontWeight: 500 }}>Email Address</th>
                        <th style={{ padding: '10px 14px', color: '#788078', fontWeight: 500 }}>Source</th>
                        <th style={{ padding: '10px 14px', color: '#788078', fontWeight: 500 }}>Subscribed On</th>
                        <th style={{ padding: '10px 14px', color: '#788078', fontWeight: 500 }}>Status</th>
                        <th style={{ padding: '10px 14px', color: '#788078', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscribers.slice(0, 5).map((sub, idx) => (
                        <tr key={sub.id} style={{ borderBottom: '1px solid #f0efe8' }}>
                          <td style={{ padding: '10px 14px', color: '#888' }}>{idx + 1}</td>
                          <td style={{ padding: '10px 14px', fontWeight: 600, color: '#1a1d19' }}>
                            <a href={`mailto:${sub.email}`} style={{ color: '#1a1d19', textDecoration: 'none' }}>
                              {sub.email}
                            </a>
                          </td>
                          <td style={{ padding: '10px 14px', color: '#666' }}>{sub.source}</td>
                          <td style={{ padding: '10px 14px', color: '#666' }}>
                            {new Date(sub.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td style={{ padding: '10px 14px' }}>
                            <span style={{ background: '#e8f5e9', color: '#2e7d32', border: '1px solid #a5d6a7', padding: '2px 8px', fontSize: '9px', fontWeight: 600 }}>
                              {sub.status.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(sub.email);
                                showToast(`✓ Copied ${sub.email}`, 'success');
                              }}
                              style={{
                                background: 'transparent',
                                border: '1px solid #ccc',
                                padding: '4px 8px',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '10px',
                                cursor: 'pointer',
                                marginRight: '8px',
                              }}
                            >
                              📋 Copy
                            </button>
                            <a
                              href={`mailto:${sub.email}?subject=Ace%20Spaces%20—%20Specifier%20Dispatch%20Monograph`}
                              style={{
                                textDecoration: 'none',
                                color: '#1a1d19',
                                border: '1px solid #ccc',
                                padding: '4px 8px',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '10px',
                              }}
                            >
                              ✉ Email
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* AI Assistant Intelligence & Multi-Channel Dispatch Hub */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', marginTop: '24px' }}>
              {/* Card 1: Architectural AI Assistant Status */}
              <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '2px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#73c991', display: 'inline-block' }} />
                    <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#168a3e', fontWeight: 600 }}>
                      AI Studio Assistant · Active
                    </span>
                  </div>
                  <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', background: '#eef7ee', color: '#1e5f22', padding: '3px 8px', borderRadius: '2px', border: '1px solid #c2e2c5' }}>
                    Groq LPU / OpenAI Ready
                  </span>
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 500, margin: '0 0 8px 0' }}>
                  Architectural Intelligence Engine
                </h3>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#596059', lineHeight: 1.6, margin: '0 0 16px 0' }}>
                  Powers the floating client concierge with grounded material knowledge, thermoforming specs, comparison tables, and sample shortcuts.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#788078' }}>Interface Layout:</span>
                    <span style={{ fontWeight: 600 }}>Half-Screen Spreadable & Full-Screen Dock</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#788078' }}>Formatting Engine:</span>
                    <span style={{ fontWeight: 600 }}>Interactive Comparison Tables & Chip Badges</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#788078' }}>Grounded Knowledge:</span>
                    <span style={{ fontWeight: 600 }}>{localMaterials.length} Materials · {localSectors.length} Typologies</span>
                  </div>
                </div>
                <div style={{ marginTop: '18px' }}>
                  <Link
                    href="/"
                    target="_blank"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      background: '#1a1d19',
                      color: '#ffffff',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      textDecoration: 'none',
                    }}
                  >
                    Open Live Storefront to Test Bot ↗
                  </Link>
                </div>
              </div>

              {/* Card 2: Multi-Channel Order & Consultation Dispatch */}
              <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '2px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#25D366', display: 'inline-block' }} />
                    <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#168a3e', fontWeight: 600 }}>
                      Multi-Channel Dispatch Hub
                    </span>
                  </div>
                  <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', background: '#f5f4ee', color: '#4a504a', padding: '3px 8px', borderRadius: '2px' }}>
                    Auto-Alerts
                  </span>
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 500, margin: '0 0 8px 0' }}>
                  Instant Specifier Order Alerts
                </h3>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#596059', lineHeight: 1.6, margin: '0 0 16px 0' }}>
                  Every sample box request and project brief dispatches structured notifications across studio communication channels.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#788078' }}>Direct WhatsApp Forwarding:</span>
                    <span style={{ color: '#25D366', fontWeight: 600 }}>Active (1-Click Liaison Link)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#788078' }}>Email Dispatch (Resend):</span>
                    <span style={{ fontWeight: 600 }}>Configurable via RESEND_API_KEY</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid #f0efe8' }}>
                    <span style={{ color: '#788078' }}>Webhook Push (Slack/Discord):</span>
                    <span style={{ fontWeight: 600 }}>Configurable via NOTIFICATION_WEBHOOK_URL</span>
                  </div>
                </div>
                <div style={{ marginTop: '18px', display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => setActiveTab('orders')}
                    style={{
                      padding: '8px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.15)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    View Sample Orders ({orders.length}) →
                  </button>
                  <button
                    onClick={() => setActiveTab('inquiries')}
                    style={{
                      padding: '8px 14px',
                      background: '#f5f4ee',
                      border: '1px solid rgba(0,0,0,0.15)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    View Consultations ({inquiries.length}) →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: HERO SLIDER MANAGER
        ========================================================================= */}
        {activeTab === 'hero' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Homepage Sequence Manager
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Hero Slider & Featured Photography
                </h2>
              </div>
              <button
                onClick={addHeroSlide}
                style={{
                  padding: '8px 16px',
                  background: '#1a1d19',
                  color: '#fff',
                  border: 'none',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '11px',
                  letterSpacing: '0.06em',
                  cursor: 'pointer',
                }}
              >
                + Add Hero Slide
              </button>
            </div>

            {/* Two-column layout: Slide Selector List & Active Slide Editor */}
            <div className="admin-two-col" style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '24px' }}>
              {/* Slide List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {localHeroSlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    onClick={() => setSelectedSlideIndex(idx)}
                    style={{
                      background: selectedSlideIndex === idx ? '#1a1d19' : '#ffffff',
                      color: selectedSlideIndex === idx ? '#ffffff' : '#1a1d19',
                      padding: '14px',
                      border: '1px solid rgba(0,0,0,0.08)',
                      cursor: 'pointer',
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'center',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ width: '54px', height: '54px', position: 'relative', flexShrink: 0, background: '#333' }}>
                      {slide.image && (
                        <Image
                          src={slide.image}
                          alt={slide.title}
                          fill
                          sizes="54px"
                          style={{ objectFit: 'cover' }}
                        />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '9px',
                        letterSpacing: '0.1em',
                        color: selectedSlideIndex === idx ? '#9ca59b' : '#788078',
                        textTransform: 'uppercase',
                      }}>
                        Slide 0{idx + 1}
                      </div>
                      <div style={{
                        fontFamily: 'var(--serif, serif)',
                        fontSize: '14px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginTop: '2px',
                      }}>
                        {slide.title} {slide.subtitle}
                      </div>
                      <div style={{
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '10px',
                        color: selectedSlideIndex === idx ? '#c4cdc4' : '#8c968c',
                      }}>
                        {slide.specimen}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }} onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => moveHeroSlide(idx, 'up')}
                        disabled={idx === 0}
                        style={{ background: 'transparent', border: 'none', color: selectedSlideIndex === idx ? '#fff' : '#333', cursor: 'pointer', fontSize: '10px' }}
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => moveHeroSlide(idx, 'down')}
                        disabled={idx === localHeroSlides.length - 1}
                        style={{ background: 'transparent', border: 'none', color: selectedSlideIndex === idx ? '#fff' : '#333', cursor: 'pointer', fontSize: '10px' }}
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Active Slide Form */}
              {localHeroSlides[selectedSlideIndex] && (
                <div style={{ background: '#ffffff', padding: '28px', border: '1px solid rgba(0,0,0,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid #f0efe8' }}>
                    <h3 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
                      Editing Slide 0{selectedSlideIndex + 1}
                    </h3>
                    <button
                      onClick={() => removeHeroSlide(selectedSlideIndex)}
                      style={{
                        background: 'transparent',
                        border: '1px solid #e57373',
                        color: '#d32f2f',
                        padding: '4px 10px',
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '10px',
                        cursor: 'pointer',
                      }}
                    >
                      Delete Slide
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Image Path (select from library or enter URL)
                      </label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          value={localHeroSlides[selectedSlideIndex].image}
                          onChange={e => updateSlideField(selectedSlideIndex, 'image', e.target.value)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            border: '1px solid #ddd',
                            fontFamily: 'Urbanist, sans-serif',
                            fontSize: '12px',
                          }}
                        />
                        <select
                          onChange={e => { if (e.target.value) updateSlideField(selectedSlideIndex, 'image', e.target.value); }}
                          value=""
                          style={{
                            padding: '8px 12px',
                            border: '1px solid #ddd',
                            fontFamily: 'Urbanist, sans-serif',
                            fontSize: '11px',
                            background: '#f8f7f2',
                          }}
                        >
                          <option value="">Choose Existing Asset...</option>
                          {mediaAssets.map(img => (
                            <option key={img} value={img}>{img.split('/').pop()}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Eyebrow Label
                      </label>
                      <input
                        type="text"
                        value={localHeroSlides[selectedSlideIndex].eyebrow}
                        onChange={e => updateSlideField(selectedSlideIndex, 'eyebrow', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Specimen Tag
                      </label>
                      <input
                        type="text"
                        value={localHeroSlides[selectedSlideIndex].specimen}
                        onChange={e => updateSlideField(selectedSlideIndex, 'specimen', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Primary Headline (Title)
                      </label>
                      <input
                        type="text"
                        value={localHeroSlides[selectedSlideIndex].title}
                        onChange={e => updateSlideField(selectedSlideIndex, 'title', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '14px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Subtitle / Serif Accent
                      </label>
                      <input
                        type="text"
                        value={localHeroSlides[selectedSlideIndex].subtitle}
                        onChange={e => updateSlideField(selectedSlideIndex, 'subtitle', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '14px', fontStyle: 'italic' }}
                      />
                    </div>

                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Editorial Narrative Copy
                      </label>
                      <textarea
                        rows={3}
                        value={localHeroSlides[selectedSlideIndex].copy}
                        onChange={e => updateSlideField(selectedSlideIndex, 'copy', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', lineHeight: 1.5 }}
                      />
                    </div>

                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Location / Typology Note
                      </label>
                      <input
                        type="text"
                        value={localHeroSlides[selectedSlideIndex].location}
                        onChange={e => updateSlideField(selectedSlideIndex, 'location', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  {/* Live Hero Card Preview */}
                  <div style={{ marginTop: '20px', border: '1px solid #ecebe4', padding: '16px', background: '#1a1d19', color: '#fff' }}>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#8c968c', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '12px' }}>
                      Preview As Rendered In Homepage Hero
                    </div>
                    <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                      <div style={{ width: '140px', height: '90px', position: 'relative', background: '#333', flexShrink: 0 }}>
                        {localHeroSlides[selectedSlideIndex].image && (
                          <Image
                            src={localHeroSlides[selectedSlideIndex].image}
                            alt="preview"
                            fill
                            sizes="140px"
                            style={{ objectFit: 'cover' }}
                          />
                        )}
                      </div>
                      <div>
                        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#9ca59b', letterSpacing: '0.08em' }}>
                          {localHeroSlides[selectedSlideIndex].eyebrow}
                        </div>
                        <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '18px', margin: '4px 0' }}>
                          {localHeroSlides[selectedSlideIndex].title}{' '}
                          <em style={{ fontStyle: 'italic' }}>{localHeroSlides[selectedSlideIndex].subtitle}</em>
                        </div>
                        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#a0aba0', maxWidth: '480px', lineHeight: 1.4 }}>
                          {localHeroSlides[selectedSlideIndex].copy}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: MATERIALS & COLOURS CATALOG (UNIFIED)
        ========================================================================= */}
        {(activeTab === 'materials' || activeTab === 'colors') && (
          <div>
            {/* Header with Title, Search, Family Filter Pills and Actions */}
            <div style={{ marginBottom: '24px', background: '#ffffff', padding: '22px 24px', border: '1px solid rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '20px', flexWrap: 'wrap', marginBottom: '18px' }}>
                <div>
                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    03 / Unified Specimen & Swatch Catalog
                  </div>
                  <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                    Materials, Finishes & Colour Swatches ({localMaterials.length})
                  </h2>
                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', marginTop: '4px' }}>
                    Comprehensive architectural slab dimensions, mineral formulations, high-res photography, and color tones.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      placeholder="Search name, code, hue, finish..."
                      value={materialSearchQuery}
                      onChange={e => setMaterialSearchQuery(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        border: '1px solid #ccc',
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '11px',
                        width: '260px',
                        background: '#faf9f5',
                      }}
                    />
                    {materialSearchQuery && (
                      <button
                        onClick={() => setMaterialSearchQuery('')}
                        style={{
                          position: 'absolute',
                          right: '6px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#888',
                          fontSize: '14px',
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => setIsAddingMaterial(true)}
                    style={{
                      padding: '8px 16px',
                      background: '#1a1d19',
                      color: '#fff',
                      border: 'none',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span>+</span>
                    <span>Add New Material / Swatch</span>
                  </button>

                  <button
                    onClick={handleSaveAll}
                    disabled={isContextLoading}
                    style={{
                      padding: '8px 18px',
                      background: '#233021',
                      color: '#ffffff',
                      border: 'none',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: isContextLoading ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span>💾</span>
                    <span>{isContextLoading ? 'Saving...' : 'Save Catalog & Push Live ✓'}</span>
                  </button>
                </div>
              </div>

              {/* Color Family Filter Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '14px', borderTop: '1px solid #f0efe8' }}>
                <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginRight: '6px' }}>
                  Filter by Palette:
                </span>
                {[
                  { key: 'all', label: 'All Palettes', count: localMaterials.length, dot: null },
                  { key: 'white', label: 'White', count: localMaterials.filter(m => m.colorFamily === 'white').length, dot: '#f7f6f2' },
                  { key: 'cream', label: 'Cream', count: localMaterials.filter(m => m.colorFamily === 'cream').length, dot: '#ece6d8' },
                  { key: 'grey', label: 'Grey', count: localMaterials.filter(m => m.colorFamily === 'grey').length, dot: '#9c9b96' },
                  { key: 'earth', label: 'Earth', count: localMaterials.filter(m => m.colorFamily === 'earth').length, dot: '#9c7b5b' },
                  { key: 'black', label: 'Black', count: localMaterials.filter(m => m.colorFamily === 'black').length, dot: '#232323' },
                  { key: 'translucent', label: 'Translucent', count: localMaterials.filter(m => m.colorFamily === 'translucent').length, dot: '#d6e4e8' },
                ].map(pill => {
                  const isActive = materialFamilyFilter === pill.key;
                  return (
                    <button
                      key={pill.key}
                      onClick={() => setMaterialFamilyFilter(pill.key)}
                      style={{
                        padding: '5px 12px',
                        background: isActive ? '#1a1d19' : '#f4f3ed',
                        color: isActive ? '#ffffff' : '#333333',
                        border: isActive ? '1px solid #1a1d19' : '1px solid rgba(0,0,0,0.06)',
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '11px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {pill.dot && (
                        <span style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          background: pill.dot,
                          border: '1px solid rgba(0,0,0,0.2)',
                          display: 'inline-block',
                        }} />
                      )}
                      <span>{pill.label}</span>
                      <span style={{
                        fontSize: '9px',
                        opacity: isActive ? 0.9 : 0.6,
                        padding: '1px 5px',
                        background: isActive ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.06)',
                        borderRadius: '10px',
                      }}>
                        {pill.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Registration Form / Modal for New Material Slab */}
            {isAddingMaterial && (
              <div
                style={{
                  background: '#ffffff',
                  padding: '28px',
                  border: '2px solid #1a1d19',
                  marginBottom: '28px',
                  boxShadow: '0 12px 36px rgba(0,0,0,0.07)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingBottom: '14px', borderBottom: '1px solid #e5e4de' }}>
                  <div>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', letterSpacing: '0.08em' }}>
                      Foundry Inventory • Catalog Addition
                    </div>
                    <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', margin: '4px 0 0 0', fontWeight: 400 }}>
                      Register New Architectural Material Slab
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddingMaterial(false)}
                    style={{
                      background: 'transparent',
                      border: '1px solid #ddd',
                      padding: '4px 10px',
                      cursor: 'pointer',
                      fontSize: '16px',
                      fontFamily: 'Urbanist, sans-serif',
                    }}
                    title="Close"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleCreateMaterial} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Row 1: Core Identifiers */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Material Slab Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Calacatta Nuvo Gold"
                        value={newMaterialForm.name}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, name: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Material Code (e.g. AC-3040)
                      </label>
                      <input
                        type="text"
                        placeholder="Auto-generated if empty"
                        value={newMaterialForm.code}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, code: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Collection Series
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Noma Solids / Veined Mineral"
                        value={newMaterialForm.collection}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, collection: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  {/* Row 2: Aesthetic & Material Taxonomy */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Color Family
                      </label>
                      <select
                        value={newMaterialForm.colorFamily}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, colorFamily: e.target.value as Material['colorFamily'] }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                      >
                        <option value="white">White</option>
                        <option value="cream">Cream</option>
                        <option value="grey">Grey</option>
                        <option value="earth">Earth</option>
                        <option value="black">Black</option>
                        <option value="translucent">Translucent</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Pattern / Aesthetic
                      </label>
                      <select
                        value={newMaterialForm.pattern}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, pattern: e.target.value as Material['pattern'] }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                      >
                        <option value="solid">Solid</option>
                        <option value="veined">Veined</option>
                        <option value="particulate">Particulate</option>
                        <option value="translucent">Translucent</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Substrate Type
                      </label>
                      <select
                        value={newMaterialForm.type}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, type: e.target.value as Material['type'] }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                      >
                        <option value="mineral">Mineral</option>
                        <option value="veined">Veined</option>
                        <option value="textured">Textured</option>
                        <option value="translucent">Translucent</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Finish Spec
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Honed Satin Matte"
                        value={newMaterialForm.finish}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, finish: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  {/* Row 3: Tone & Hex Color & Transmission */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Color Tone / Nuance (e.g. Pure Chalk White)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Warm Linen Cream with golden taupe undertones"
                        value={newMaterialForm.colour}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, colour: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Hex Color Swatch
                      </label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="color"
                          value={newMaterialForm.hexColor}
                          onChange={e => setNewMaterialForm(prev => ({ ...prev, hexColor: e.target.value }))}
                          style={{ width: '42px', height: '38px', border: '1px solid #ccc', padding: 0, cursor: 'pointer', flexShrink: 0 }}
                        />
                        <input
                          type="text"
                          value={newMaterialForm.hexColor}
                          onChange={e => setNewMaterialForm(prev => ({ ...prev, hexColor: e.target.value }))}
                          placeholder="#f4f3ef"
                          style={{ flex: 1, padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Light Transmission
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Low (6%) or Opaque"
                        value={newMaterialForm.lightTransmission}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, lightTransmission: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  {/* Row 4: Dimensions, Thicknesses & Fire Rating */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Standard Slab Dimensions
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 3660 mm × 760 mm"
                        value={newMaterialForm.dimensions}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, dimensions: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Thickness Options (comma separated)
                      </label>
                      <input
                        type="text"
                        placeholder="12mm, 19mm"
                        value={newMaterialForm.thicknessOptions}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, thicknessOptions: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Fire Performance Rating
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Class 1 / Class A (ASTM E84)"
                        value={newMaterialForm.fireRating}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, fireRating: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  {/* Row 5: Applications & Care Guide */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Recommended Applications (comma separated)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Kitchen Worktops, Wall Cladding, Monoliths"
                        value={newMaterialForm.applications}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, applications: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Architectural Care & Maintenance Guide
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Daily cleaning with damp microfibre cloth and mild neutral detergent."
                        value={newMaterialForm.careGuide}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, careGuide: e.target.value }))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  {/* Row 6: Imagery & In-Situ Gallery */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ border: '1px solid #e5e4de', padding: '14px', background: '#faf9f6' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Macro Slab Texture Specimen Image
                      </label>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                        <input
                          type="text"
                          placeholder="/materials/pattern_calacatta_greige.jpg"
                          value={newMaterialForm.textureImage}
                          onChange={e => setNewMaterialForm(prev => ({ ...prev, textureImage: e.target.value }))}
                          style={{ flex: 1, padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                        <select
                          value=""
                          onChange={e => {
                            if (e.target.value) setNewMaterialForm(prev => ({ ...prev, textureImage: e.target.value }));
                          }}
                          style={{ padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        >
                          <option value="">Media Asset...</option>
                          {mediaAssets.map(img => (
                            <option key={`tex-${img}`} value={img}>{img.split('/').pop()}</option>
                          ))}
                        </select>
                      </div>
                      {newMaterialForm.textureImage && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={newMaterialForm.textureImage}
                            alt="Texture preview"
                            style={{ width: '64px', height: '48px', objectFit: 'cover', border: '1px solid #ccc' }}
                            onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                          />
                          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                            Macro Texture Specimen Preview
                          </span>
                        </div>
                      )}
                    </div>

                    <div style={{ border: '1px solid #e5e4de', padding: '14px', background: '#faf9f6' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Primary In-Situ Spatial Application Photo
                      </label>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                        <input
                          type="text"
                          placeholder="/images/images/app_residential_stonique_1.jpg"
                          value={newMaterialForm.inSituImage || newMaterialForm.image}
                          onChange={e => setNewMaterialForm(prev => ({ ...prev, inSituImage: e.target.value, image: e.target.value }))}
                          style={{ flex: 1, padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                        <select
                          value=""
                          onChange={e => {
                            if (e.target.value) setNewMaterialForm(prev => ({ ...prev, inSituImage: e.target.value, image: e.target.value }));
                          }}
                          style={{ padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        >
                          <option value="">Media Asset...</option>
                          {mediaAssets.map(img => (
                            <option key={`app-${img}`} value={img}>{img.split('/').pop()}</option>
                          ))}
                        </select>
                      </div>
                      {(newMaterialForm.inSituImage || newMaterialForm.image) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={newMaterialForm.inSituImage || newMaterialForm.image}
                            alt="Application preview"
                            style={{ width: '64px', height: '48px', objectFit: 'cover', border: '1px solid #ccc' }}
                            onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                          />
                          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                            Primary In-Situ Installation Preview
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 6B: Specimen Zoom Multi-Angle Gallery & CSS Fallback Gradient */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '16px' }}>
                    <div style={{ border: '1px solid #e5e4de', padding: '14px', background: '#faf9f6' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                        Specimen Zoom Multi-Angle Gallery URLs (comma separated)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. /images/images/app_1.jpg, /images/images/app_2.jpg"
                        value={newMaterialForm.inSituImagesText}
                        onChange={e => setNewMaterialForm(prev => ({ ...prev, inSituImagesText: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', marginBottom: '6px' }}
                      />
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                        Powers the interactive multi-angle specimen carousel on the specimen detail page.
                      </div>
                    </div>

                    <div style={{ border: '1px solid #e5e4de', padding: '14px', background: '#faf9f6' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <label style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', letterSpacing: '0.05em' }}>
                          Live CSS Gradient Fallback
                        </label>
                        <button
                          type="button"
                          onClick={() => setNewMaterialForm(prev => ({
                            ...prev,
                            textureCss: `linear-gradient(135deg, ${prev.hexColor || '#f4f3ef'} 0%, rgba(20,23,19,0.06) 100%)`,
                          }))}
                          style={{
                            background: '#1a1d19',
                            color: '#ffffff',
                            border: 'none',
                            padding: '2px 8px',
                            fontFamily: 'Urbanist, sans-serif',
                            fontSize: '9px',
                            cursor: 'pointer',
                          }}
                        >
                          Auto from Hex
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            background: newMaterialForm.textureCss || newMaterialForm.hexColor,
                            border: '1px solid rgba(0,0,0,0.15)',
                            flexShrink: 0,
                          }}
                        />
                        <input
                          type="text"
                          placeholder="linear-gradient(135deg, #f4f3ef 0%, rgba(20,23,19,0.06) 100%)"
                          value={newMaterialForm.textureCss}
                          onChange={e => setNewMaterialForm(prev => ({ ...prev, textureCss: e.target.value }))}
                          style={{ flex: 1, padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 7: Architectural Description */}
                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px', letterSpacing: '0.05em' }}>
                      Architectural Narrative & Specification Description
                    </label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Engineered solid surface architectural slab formulated for high-traffic monolithic surfaces, seamless fabrication, and tactile warmth."
                      value={newMaterialForm.description}
                      onChange={e => setNewMaterialForm(prev => ({ ...prev, description: e.target.value }))}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', lineHeight: 1.5 }}
                    />
                  </div>

                  {/* Submission buttons */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '12px', borderTop: '1px solid #e5e4de' }}>
                    <button
                      type="button"
                      onClick={() => setIsAddingMaterial(false)}
                      style={{
                        padding: '10px 20px',
                        background: '#f0efe8',
                        color: '#1a1d19',
                        border: '1px solid #ccc',
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '11px',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isContextLoading}
                      style={{
                        padding: '10px 24px',
                        background: '#1a1d19',
                        color: '#ffffff',
                        border: 'none',
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '11px',
                        fontWeight: 600,
                        letterSpacing: '0.05em',
                        cursor: isContextLoading ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <span>✓</span>
                      <span>{isContextLoading ? 'Registering Slab...' : 'Create & Register Material Slab'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Two column: List of Materials & Full Material Editor */}
            <div className="admin-two-col" style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '24px' }}>
              {/* Materials Filter and List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '780px', overflowY: 'auto', paddingRight: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 2px 8px 2px', borderBottom: '1px solid #f0efe8', marginBottom: '2px' }}>
                  <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078' }}>
                    Specimens ({
                      localMaterials.filter(m => {
                        if (materialFamilyFilter !== 'all' && (m.colorFamily || '').toLowerCase() !== materialFamilyFilter.toLowerCase()) return false;
                        const q = materialSearchQuery.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (m.name && m.name.toLowerCase().includes(q)) ||
                          (m.code && m.code.toLowerCase().includes(q)) ||
                          (m.collection && m.collection.toLowerCase().includes(q)) ||
                          (m.colour && m.colour.toLowerCase().includes(q)) ||
                          (m.finish && m.finish.toLowerCase().includes(q)) ||
                          (m.colorFamily && m.colorFamily.toLowerCase().includes(q)) ||
                          (m.hexColor && m.hexColor.toLowerCase().includes(q))
                        );
                      }).length
                    })
                  </span>
                  {materialFamilyFilter !== 'all' && (
                    <button
                      onClick={() => setMaterialFamilyFilter('all')}
                      style={{ background: 'none', border: 'none', color: '#788078', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Reset filter
                    </button>
                  )}
                </div>

                {localMaterials
                  .filter(m => {
                    if (materialFamilyFilter !== 'all' && (m.colorFamily || '').toLowerCase() !== materialFamilyFilter.toLowerCase()) {
                      return false;
                    }
                    const q = materialSearchQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (m.name && m.name.toLowerCase().includes(q)) ||
                      (m.code && m.code.toLowerCase().includes(q)) ||
                      (m.collection && m.collection.toLowerCase().includes(q)) ||
                      (m.colour && m.colour.toLowerCase().includes(q)) ||
                      (m.finish && m.finish.toLowerCase().includes(q)) ||
                      (m.colorFamily && m.colorFamily.toLowerCase().includes(q)) ||
                      (m.hexColor && m.hexColor.toLowerCase().includes(q))
                    );
                  })
                  .map(mat => {
                    const isSelected = selectedMaterialSlug === mat.slug;
                    const previewThumb = mat.textureImage || mat.swatch || mat.image || (mat.inSituImages && mat.inSituImages[0]);
                    return (
                      <div
                        key={mat.slug}
                        onClick={() => setSelectedMaterialSlug(mat.slug)}
                        style={{
                          background: isSelected ? '#1a1d19' : '#ffffff',
                          color: isSelected ? '#ffffff' : '#1a1d19',
                          padding: '12px 14px',
                          border: isSelected ? '1px solid #1a1d19' : '1px solid rgba(0,0,0,0.08)',
                          boxShadow: isSelected ? '0 4px 12px rgba(0,0,0,0.08)' : 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {/* Perfect Circular Swatch Dot */}
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            aspectRatio: '1 / 1',
                            background: mat.hexColor || '#e0dfd5',
                            border: isSelected ? '2px solid #ffffff' : '1px solid rgba(0,0,0,0.15)',
                            flexShrink: 0,
                            position: 'relative',
                            overflow: 'hidden',
                            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.06)',
                          }}
                        >
                          {previewThumb ? (
                            <img
                              src={previewThumb}
                              alt={mat.name}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                              onError={e => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '100%',
                                height: '100%',
                                background: mat.textureCss || mat.hexColor || '#e0dfd5',
                              }}
                            />
                          )}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {mat.name}
                          </div>
                          <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: isSelected ? '#a3aea0' : '#788078', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {mat.code || 'SLAB'} · {mat.finish || mat.collection}
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px', flexShrink: 0 }}>
                          <span style={{
                            fontFamily: 'Urbanist, sans-serif',
                            fontSize: '9px',
                            textTransform: 'uppercase',
                            padding: '2px 6px',
                            background: isSelected ? '#2d332c' : '#f0efe8',
                            color: isSelected ? '#d8ded5' : '#555555',
                            borderRadius: '2px',
                          }}>
                            {mat.colorFamily}
                          </span>
                          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: isSelected ? '#8c9689' : '#888888' }}>
                            {mat.hexColor}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Material Editor */}
              {selectedMaterial && (
                <div style={{ background: '#ffffff', padding: '28px', border: '1px solid rgba(0,0,0,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid #f0efe8' }}>
                    <div>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase' }}>
                        Material Specification
                      </div>
                      <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '18px', margin: '4px 0 0 0' }}>
                        {selectedMaterial.name} ({selectedMaterial.code})
                      </h3>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        onClick={handleSaveAll}
                        disabled={isContextLoading}
                        style={{
                          padding: '6px 14px',
                          background: '#1a1d19',
                          color: '#ffffff',
                          border: 'none',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          fontWeight: 600,
                          letterSpacing: '0.05em',
                          cursor: isContextLoading ? 'wait' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span>💾</span>
                        <span>{isContextLoading ? 'Saving...' : 'Save Material & Push Live'}</span>
                      </button>
                      <Link
                        href={`/materials/${selectedMaterial.slug}`}
                        target="_blank"
                        style={{
                          padding: '6px 12px',
                          background: '#f0efe8',
                          color: '#1a1d19',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          textDecoration: 'none',
                        }}
                      >
                        View Public Page ↗
                      </Link>
                      <button
                        onClick={() => deleteMaterial(selectedMaterial.slug)}
                        style={{
                          background: 'transparent',
                          border: '1px solid #e57373',
                          color: '#d32f2f',
                          padding: '6px 12px',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* CARD 1: Swatch & Visual Color Tone */}
                    <div style={{ background: '#faf9f5', border: '1px solid #e8e6df', padding: '18px 20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', paddingBottom: '8px', borderBottom: '1px solid #e5e3dc' }}>
                        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 600, color: '#1a1d19', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          01 / Swatch & Visual Color Tone
                        </div>
                        <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                          Live Preview & Tone Formula
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr', gap: '16px', alignItems: 'center', marginBottom: '16px' }}>
                        {/* Perfect Circle Swatch Preview */}
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                          <div
                            style={{
                              width: '56px',
                              height: '56px',
                              borderRadius: '50%',
                              aspectRatio: '1 / 1',
                              background: selectedMaterial.hexColor || '#e5e4de',
                              border: '2px solid rgba(0,0,0,0.15)',
                              overflow: 'hidden',
                              position: 'relative',
                              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                            }}
                          >
                            {(selectedMaterial.textureImage || selectedMaterial.swatch || selectedMaterial.image) ? (
                              <img
                                src={selectedMaterial.textureImage || selectedMaterial.swatch || selectedMaterial.image}
                                alt={selectedMaterial.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                              />
                            ) : (
                              <div style={{ width: '100%', height: '100%', background: selectedMaterial.textureCss || selectedMaterial.hexColor }} />
                            )}
                          </div>
                          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#788078' }}>
                            Swatch
                          </span>
                        </div>

                        {/* Hex Picker & Input */}
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Hex Tone & Color Picker
                          </label>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <input
                              type="color"
                              value={selectedMaterial.hexColor || '#e5e4de'}
                              onChange={e => updateMaterialField(selectedMaterial.slug, 'hexColor', e.target.value)}
                              style={{ width: '38px', height: '36px', border: '1px solid #ccc', cursor: 'pointer', padding: 0 }}
                            />
                            <input
                              type="text"
                              value={selectedMaterial.hexColor || ''}
                              onChange={e => updateMaterialField(selectedMaterial.slug, 'hexColor', e.target.value)}
                              placeholder="#e5e4de"
                              style={{ flex: 1, padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#ffffff' }}
                            />
                          </div>
                        </div>

                        {/* Color Family */}
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Color Family
                          </label>
                          <select
                            value={selectedMaterial.colorFamily}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'colorFamily', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                          >
                            <option value="white">White</option>
                            <option value="cream">Cream</option>
                            <option value="grey">Grey</option>
                            <option value="earth">Earth</option>
                            <option value="black">Black</option>
                            <option value="translucent">Translucent</option>
                          </select>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Finish Surface Spec
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.finish || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'finish', e.target.value)}
                            placeholder="e.g. Honed Satin Matte"
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#ffffff' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Substrate Type
                          </label>
                          <select
                            value={selectedMaterial.type || 'mineral'}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'type', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                          >
                            <option value="mineral">Mineral</option>
                            <option value="veined">Veined</option>
                            <option value="textured">Textured</option>
                            <option value="translucent">Translucent</option>
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Pattern / Aesthetic
                          </label>
                          <select
                            value={selectedMaterial.pattern || 'solid'}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'pattern', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                          >
                            <option value="solid">Solid</option>
                            <option value="veined">Veined</option>
                            <option value="particulate">Particulate</option>
                            <option value="translucent">Translucent</option>
                          </select>
                        </div>
                      </div>

                      {/* Live CSS Gradient Swatch Fallback */}
                      <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #e5e3dc' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <label style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078' }}>
                            Live CSS Gradient Fallback (Instant Specimen Texture)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const grad = `linear-gradient(135deg, ${selectedMaterial.hexColor || '#f4f3ef'} 0%, rgba(20,23,19,0.06) 100%)`;
                              updateMaterialField(selectedMaterial.slug, 'textureCss', grad);
                            }}
                            style={{
                              background: '#1a1d19',
                              color: '#ffffff',
                              border: 'none',
                              padding: '3px 8px',
                              fontFamily: 'Urbanist, sans-serif',
                              fontSize: '9px',
                              cursor: 'pointer',
                            }}
                          >
                            Auto-Generate from Hex ({selectedMaterial.hexColor || '#e5e4de'})
                          </button>
                        </div>
                        <input
                          type="text"
                          value={selectedMaterial.textureCss || ''}
                          onChange={e => updateMaterialField(selectedMaterial.slug, 'textureCss', e.target.value)}
                          placeholder="e.g. linear-gradient(135deg, #e8e2d5 0%, rgba(20,23,19,0.06) 100%)"
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#ffffff' }}
                        />
                      </div>
                    </div>

                    {/* CARD 2: Slab Specifications & Sizing */}
                    <div style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)', padding: '18px 20px' }}>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 600, color: '#1a1d19', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '14px', paddingBottom: '8px', borderBottom: '1px solid #f0efe8' }}>
                        02 / Architectural Specifications & Sizing
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Material Name
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.name}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'name', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Material Code
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.code}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'code', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Collection Series
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.collection}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'collection', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Color Tone Nuance / Hue Description
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.colour || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'colour', e.target.value)}
                            placeholder="e.g. Pure Chalk White / Warm Alabaster"
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Light Transmission
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.lightTransmission || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'lightTransmission', e.target.value)}
                            placeholder="e.g. Low (6%) or Opaque"
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Fire Performance Rating
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.fireRating || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'fireRating', e.target.value)}
                            placeholder="e.g. Class 1 / Class A (ASTM E84)"
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Dimensions (e.g. 3660 mm × 760 mm)
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.dimensions || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'dimensions', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Thicknesses (comma separated: 12mm, 20mm)
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.thicknessOptions?.join(', ') || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'thicknessOptions', e.target.value.split(',').map(s => s.trim()))}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* CARD 3: Photography & High-Res Specimens */}
                    <div style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)', padding: '18px 20px' }}>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 600, color: '#1a1d19', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '14px', paddingBottom: '8px', borderBottom: '1px solid #f0efe8' }}>
                        03 / Photography & High-Res Specimens
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                        {/* Macro Texture */}
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Macro Slab Texture Specimen Image URL
                          </label>
                          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                            <input
                              type="text"
                              value={selectedMaterial.textureImage || ''}
                              onChange={e => updateMaterialField(selectedMaterial.slug, 'textureImage', e.target.value)}
                              placeholder="/assets/..."
                              style={{ flex: 1, padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                            />
                            <select
                              onChange={e => { if (e.target.value) updateMaterialField(selectedMaterial.slug, 'textureImage', e.target.value); }}
                              value=""
                              style={{ padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#f8f7f2' }}
                            >
                              <option value="">Media...</option>
                              {mediaAssets.map(img => (
                                <option key={`edit-tex-${img}`} value={img}>{img.split('/').pop()}</option>
                              ))}
                            </select>
                          </div>
                          {selectedMaterial.textureImage && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <img
                                src={selectedMaterial.textureImage}
                                alt="Texture"
                                style={{ width: '40px', height: '30px', objectFit: 'cover', border: '1px solid #ddd' }}
                                onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                              />
                              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                                Texture Macro Specimen
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Primary In-Situ / Application Photo */}
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Primary In-Situ Installation Photo URL
                          </label>
                          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                            <input
                              type="text"
                              value={selectedMaterial.inSituImage || selectedMaterial.image || ''}
                              onChange={e => {
                                updateMaterialField(selectedMaterial.slug, 'inSituImage', e.target.value);
                                updateMaterialField(selectedMaterial.slug, 'image', e.target.value);
                              }}
                              placeholder="/assets/..."
                              style={{ flex: 1, padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                            />
                            <select
                              onChange={e => {
                                if (e.target.value) {
                                  updateMaterialField(selectedMaterial.slug, 'inSituImage', e.target.value);
                                  updateMaterialField(selectedMaterial.slug, 'image', e.target.value);
                                }
                              }}
                              value=""
                              style={{ padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#f8f7f2' }}
                            >
                              <option value="">Media...</option>
                              {mediaAssets.map(img => (
                                <option key={`edit-app-${img}`} value={img}>{img.split('/').pop()}</option>
                              ))}
                            </select>
                          </div>
                          {(selectedMaterial.inSituImage || selectedMaterial.image) && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <img
                                src={selectedMaterial.inSituImage || selectedMaterial.image}
                                alt="In-situ application"
                                style={{ width: '40px', height: '30px', objectFit: 'cover', border: '1px solid #ddd' }}
                                onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                              />
                              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                                Primary Installation Preview
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Interactive Specimen Zoom Gallery */}
                      <div style={{ padding: '14px', background: '#faf9f6', border: '1px solid #e5e4de' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078' }}>
                              Interactive Specimen Zoom Gallery (Multi-Angle Photography)
                            </div>
                            <div style={{ fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: '#555', marginTop: '2px' }}>
                              Powers the multi-angle zoom viewer (<code style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}>SpecimenZoomViewer</code>) on public specimen detail pages.
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const current = Array.isArray(selectedMaterial.inSituImages) ? [...selectedMaterial.inSituImages] : (selectedMaterial.image ? [selectedMaterial.image] : []);
                              updateMaterialField(selectedMaterial.slug, 'inSituImages', [...current, '/images/images/app_residential_calacatta_greige_1.jpg']);
                            }}
                            style={{
                              background: '#1a1d19',
                              color: '#ffffff',
                              border: 'none',
                              padding: '4px 10px',
                              fontFamily: 'Urbanist, sans-serif',
                              fontSize: '10px',
                              cursor: 'pointer',
                            }}
                          >
                            + Add Angle Photo
                          </button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {((selectedMaterial.inSituImages && selectedMaterial.inSituImages.length > 0)
                            ? selectedMaterial.inSituImages
                            : (selectedMaterial.image ? [selectedMaterial.image] : [])
                          ).map((angleImg, idx) => (
                            <div key={`mat-angle-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fff', padding: '8px 12px', border: '1px solid #ddd' }}>
                              <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', width: '60px', color: '#888' }}>
                                Angle #{idx + 1}
                              </span>
                              <img
                                src={angleImg}
                                alt={`Angle ${idx + 1}`}
                                style={{ width: '40px', height: '30px', objectFit: 'cover', border: '1px solid #ccc' }}
                                onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                              />
                              <input
                                type="text"
                                value={angleImg}
                                onChange={e => {
                                  const current = Array.isArray(selectedMaterial.inSituImages) ? [...selectedMaterial.inSituImages] : [selectedMaterial.image || ''];
                                  current[idx] = e.target.value;
                                  updateMaterialField(selectedMaterial.slug, 'inSituImages', current);
                                }}
                                style={{ flex: 1, padding: '6px 10px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                              />
                              <select
                                onChange={e => {
                                  if (e.target.value) {
                                    const current = Array.isArray(selectedMaterial.inSituImages) ? [...selectedMaterial.inSituImages] : [selectedMaterial.image || ''];
                                    current[idx] = e.target.value;
                                    updateMaterialField(selectedMaterial.slug, 'inSituImages', current);
                                  }
                                }}
                                value=""
                                style={{ padding: '6px 8px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', background: '#f8f7f2' }}
                              >
                                <option value="">Media...</option>
                                {mediaAssets.map(img => (
                                  <option key={`angle-sel-${idx}-${img}`} value={img}>{img.split('/').pop()}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  const current = (Array.isArray(selectedMaterial.inSituImages) ? [...selectedMaterial.inSituImages] : [selectedMaterial.image || '']).filter((_, i) => i !== idx);
                                  updateMaterialField(selectedMaterial.slug, 'inSituImages', current);
                                }}
                                style={{
                                  background: 'transparent',
                                  border: '1px solid #e57373',
                                  color: '#d32f2f',
                                  padding: '4px 8px',
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '10px',
                                  cursor: 'pointer',
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* CARD 4: Applications, Care & Description */}
                    <div style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)', padding: '18px 20px' }}>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 600, color: '#1a1d19', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '14px', paddingBottom: '8px', borderBottom: '1px solid #f0efe8' }}>
                        04 / Architectural Applications & Care
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Recommended Applications (comma separated)
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.applications?.join(', ') || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'applications', e.target.value.split(',').map(s => s.trim()))}
                            placeholder="e.g. Kitchen Worktops, Wall Cladding, Bespoke Monoliths"
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Architectural Care & Maintenance Guide
                          </label>
                          <input
                            type="text"
                            value={selectedMaterial.careGuide || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'careGuide', e.target.value)}
                            placeholder="e.g. Daily cleaning with damp microfibre cloth and mild neutral detergent."
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                            Architectural Description & Specification Narrative
                          </label>
                          <textarea
                            rows={3}
                            value={selectedMaterial.description || ''}
                            onChange={e => updateMaterialField(selectedMaterial.slug, 'description', e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', lineHeight: 1.5 }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}


        {/* =========================================================================
            TAB 5: APPLICATIONS & CASE STUDY PHOTOGRAPHY
        ========================================================================= */}
        {activeTab === 'applications' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Architectural Typology Manager
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Applications & Installation Photography
                </h2>
              </div>
              <Link
                href={`/applications/${selectedSector?.id || 'residential'}`}
                target="_blank"
                style={{
                  padding: '8px 16px',
                  background: '#1a1d19',
                  color: '#fff',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '11px',
                  textDecoration: 'none',
                }}
              >
                View Sector Live Page ↗
              </Link>
            </div>

            {/* Sector Selector Buttons */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
              {localSectors.map(sec => (
                <button
                  key={sec.id}
                  onClick={() => setSelectedSectorId(sec.id)}
                  style={{
                    padding: '10px 16px',
                    background: selectedSectorId === sec.id ? '#1a1d19' : '#ffffff',
                    color: selectedSectorId === sec.id ? '#ffffff' : '#1a1d19',
                    border: '1px solid rgba(0,0,0,0.08)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  {sec.sectorNumber} · {sec.title}
                </button>
              ))}
            </div>

            {/* Selected Sector Editor */}
            {selectedSector && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                {/* Sector Narrative Form */}
                <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                  <h3 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 16px 0' }}>
                    Sector Narrative & Architectural Specs
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Sector Title
                      </label>
                      <input
                        type="text"
                        value={selectedSector.title}
                        onChange={e => updateSectorField(selectedSector.id, 'title', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '14px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Tagline / Architectural Concept
                      </label>
                      <input
                        type="text"
                        value={selectedSector.tagline}
                        onChange={e => updateSectorField(selectedSector.id, 'tagline', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Overview Paragraph
                      </label>
                      <textarea
                        rows={3}
                        value={selectedSector.overview}
                        onChange={e => updateSectorField(selectedSector.id, 'overview', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', lineHeight: 1.5 }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                          Typical Thickness
                        </label>
                        <input
                          type="text"
                          value={selectedSector.typicalThickness || ''}
                          onChange={e => updateSectorField(selectedSector.id, 'typicalThickness', e.target.value)}
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                          Joint Visibility
                        </label>
                        <input
                          type="text"
                          value={selectedSector.jointVisibility || ''}
                          onChange={e => updateSectorField(selectedSector.id, 'jointVisibility', e.target.value)}
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Fabrication & Seam Detailing Note
                      </label>
                      <textarea
                        rows={2}
                        value={selectedSector.fabricationNote || ''}
                        onChange={e => updateSectorField(selectedSector.id, 'fabricationNote', e.target.value)}
                        placeholder="e.g. Custom thermoformed integral coved corners and silicone-free chemical welding..."
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', lineHeight: 1.5 }}
                      />
                    </div>

                    {/* Sector Architectural Elements */}
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '6px' }}>
                        Typical Architectural Elements ({selectedSector.elements?.length || 0})
                      </label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto', marginBottom: '8px' }}>
                        {selectedSector.elements?.map((elem, eIdx) => (
                          <div
                            key={eIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              background: '#f8f7f2',
                              padding: '6px 10px',
                              border: '1px solid #eee',
                              fontSize: '11px',
                              fontFamily: 'Urbanist, sans-serif',
                            }}
                          >
                            <span style={{ color: '#73c991', fontSize: '12px' }}>•</span>
                            <span style={{ flex: 1 }}>{elem}</span>
                            <button
                              type="button"
                              onClick={() => removeSectorElement(selectedSector.id, eIdx)}
                              style={{ background: 'transparent', border: 'none', color: '#c62828', cursor: 'pointer', fontSize: '13px', padding: '0 4px' }}
                              title="Remove element"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          placeholder="Add new architectural element..."
                          value={newSectorElementText}
                          onChange={e => setNewSectorElementText(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSectorElement(selectedSector.id, newSectorElementText);
                            }
                          }}
                          style={{ flex: 1, padding: '6px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                        <button
                          type="button"
                          onClick={() => addSectorElement(selectedSector.id, newSectorElementText)}
                          style={{ padding: '6px 12px', background: '#1a1d19', color: '#fff', border: 'none', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', cursor: 'pointer' }}
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sector Photography Gallery Manager */}
                <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
                      Sector Photography Gallery ({selectedSector.images?.length || 0})
                    </h3>
                    <button
                      onClick={() => setIsAddingSectorPhoto(true)}
                      style={{
                        padding: '6px 12px',
                        background: '#1a1d19',
                        color: '#fff',
                        border: 'none',
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '10px',
                        cursor: 'pointer',
                      }}
                    >
                      + Add Photo
                    </button>
                  </div>

                  {/* Add photo inline modal */}
                  {isAddingSectorPhoto && (
                    <div style={{ background: '#f8f7f2', padding: '16px', border: '1px solid #ddd', marginBottom: '16px' }}>
                      <form onSubmit={handleAddSectorPhoto} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666' }}>
                            Image Path (or select from media)
                          </label>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="text"
                              required
                              placeholder="/images/images/..."
                              value={newSectorPhotoForm.src}
                              onChange={e => setNewSectorPhotoForm(prev => ({ ...prev, src: e.target.value }))}
                              style={{ flex: 1, padding: '6px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                            />
                            <select
                              onChange={e => { if (e.target.value) setNewSectorPhotoForm(prev => ({ ...prev, src: e.target.value })); }}
                              value=""
                              style={{ padding: '6px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}
                            >
                              <option value="">Pick Asset...</option>
                              {mediaAssets.map(img => (
                                <option key={img} value={img}>{img.split('/').pop()}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <input
                            type="text"
                            placeholder="Caption (e.g. Monolithic Island)"
                            value={newSectorPhotoForm.caption}
                            onChange={e => setNewSectorPhotoForm(prev => ({ ...prev, caption: e.target.value }))}
                            style={{ padding: '6px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                          />
                          <input
                            type="text"
                            placeholder="Tag (e.g. Countertop)"
                            value={newSectorPhotoForm.tag}
                            onChange={e => setNewSectorPhotoForm(prev => ({ ...prev, tag: e.target.value }))}
                            style={{ padding: '6px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => setIsAddingSectorPhoto(false)}
                            style={{ padding: '4px 10px', background: 'transparent', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', cursor: 'pointer' }}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            style={{ padding: '4px 12px', background: '#1a1d19', color: '#fff', border: 'none', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', cursor: 'pointer' }}
                          >
                            Add To Gallery
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Gallery Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '12px', maxHeight: '480px', overflowY: 'auto' }}>
                    {selectedSector.images?.map((img, pIdx) => (
                      <div key={pIdx} style={{ position: 'relative', border: '1px solid #eee', background: '#f8f7f2' }}>
                        <div style={{ width: '100%', height: '100px', position: 'relative' }}>
                          <Image
                            src={img.src}
                            alt={img.alt || 'photo'}
                            fill
                            sizes="140px"
                            style={{ objectFit: 'cover' }}
                          />
                        </div>
                        <div style={{ padding: '6px', fontFamily: 'Urbanist, sans-serif', fontSize: '9px' }}>
                          <div style={{ color: '#333', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {img.caption || img.tag}
                          </div>
                          <button
                            onClick={() => removeSectorPhoto(selectedSector.id, pIdx)}
                            style={{
                              marginTop: '4px',
                              background: 'transparent',
                              border: 'none',
                              color: '#c62828',
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            Remove ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Sector Recommended Material Gallery (Powers Application Material Gallery) */}
                  <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)', marginTop: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <div>
                        <h3 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
                          Sector Recommended Materials Gallery ({selectedSector.recommendedMaterials?.length || 0})
                        </h3>
                        <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', margin: '4px 0 0 0' }}>
                          Powers the interactive material palette & spec gallery on the /applications/{selectedSector.id} frontend page.
                        </p>
                      </div>
                    </div>

                    {/* Add Material to Sector Palette Bar */}
                    <div style={{ background: '#f8f7f2', padding: '14px', border: '1px solid #e5e4de', marginBottom: '18px' }}>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#555', marginBottom: '8px' }}>
                        + Add Material to this Sector Palette
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1.6fr auto', gap: '8px' }}>
                        <select
                          value={newSectorMaterialSlug}
                          onChange={e => setNewSectorMaterialSlug(e.target.value)}
                          style={{ padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        >
                          <option value="">Select Material from Catalog...</option>
                          {localMaterials.map(m => (
                            <option key={m.slug} value={m.slug}>
                              {m.name} ({m.collection})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Recommended Finish (e.g. Ultra-smooth Satin Clean)"
                          value={newSectorMaterialFinish}
                          onChange={e => setNewSectorMaterialFinish(e.target.value)}
                          style={{ padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        />
                        <button
                          type="button"
                          onClick={() => addSectorRecommendedMaterial(selectedSector.id, newSectorMaterialSlug, newSectorMaterialFinish)}
                          style={{
                            padding: '7px 16px',
                            background: '#1a1d19',
                            color: '#fff',
                            border: 'none',
                            fontFamily: 'Urbanist, sans-serif',
                            fontSize: '10px',
                            cursor: 'pointer',
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                          }}
                        >
                          Add to Gallery
                        </button>
                      </div>
                    </div>

                    {/* Material Cards Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
                      {(selectedSector.recommendedMaterials || []).map(rec => {
                        const cleanSlug = (rec.slug || '').toLowerCase().trim();
                        const cleanName = (rec.name || '').toLowerCase().trim();
                        const strip = (s: string) => s.replace(/^(dupont-corian-|pattern-|corian-|css-)/, '').replace(/-sheet$/, '');

                        const matDetail = localMaterials.find(m => {
                          const mSlug = m.slug.toLowerCase();
                          const mName = m.name.toLowerCase();
                          if (mSlug === cleanSlug) return true;
                          if (strip(mSlug) === strip(cleanSlug)) return true;
                          if (cleanSlug && (mSlug.includes(cleanSlug) || cleanSlug.includes(mSlug))) return true;
                          if (cleanName && (mName.includes(cleanName) || cleanName.includes(mName))) return true;
                          return false;
                        });

                        const swatchImage = [matDetail?.textureImage, matDetail?.swatch, matDetail?.image, matDetail?.inSituImage]
                          .find(src => src && isValidImageSrc(src));

                        return (
                          <div
                            key={rec.slug}
                            style={{
                              border: '1px solid #e0dfd5',
                              background: '#faf9f5',
                              padding: '12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {/* Color/Texture Swatch */}
                              <div
                                style={{
                                  width: '42px',
                                  height: '42px',
                                  borderRadius: '4px',
                                  border: '1px solid rgba(0,0,0,0.12)',
                                  background: matDetail?.hexColor || matDetail?.textureCss || '#e0dfd5',
                                  flexShrink: 0,
                                  position: 'relative',
                                  overflow: 'hidden',
                                }}
                              >
                                {swatchImage && (
                                  <Image
                                    src={swatchImage}
                                    alt={matDetail?.name || rec.name}
                                    fill
                                    sizes="42px"
                                    style={{ objectFit: 'cover' }}
                                  />
                                )}
                              </div>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '14px', fontWeight: 600, color: '#1a1d19', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {matDetail?.name || rec.name}
                                </div>
                                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#788078', textTransform: 'uppercase' }}>
                                  {matDetail?.collection || 'Curated Spec'} • /{matDetail?.slug || rec.slug}
                                </div>
                              </div>
                            </div>

                            <div>
                              <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '3px' }}>
                                Recommended Finish
                              </label>
                              <input
                                type="text"
                                value={rec.finish}
                                onChange={e => updateSectorRecommendedMaterialFinish(selectedSector.id, rec.slug, e.target.value)}
                                style={{
                                  width: '100%',
                                  boxSizing: 'border-box',
                                  padding: '5px 8px',
                                  border: '1px solid #d0cfc7',
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '10px',
                                  background: '#fff',
                                }}
                              />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px solid #ecebe4' }}>
                              <Link
                                href={`/materials/${matDetail?.slug || rec.slug}`}
                                target="_blank"
                                style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '9px', color: '#2a3029', textDecoration: 'none' }}
                              >
                                Inspect Material ↗
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeSectorRecommendedMaterial(selectedSector.id, rec.slug)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#c62828',
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '9px',
                                  cursor: 'pointer',
                                  padding: 0,
                                }}
                              >
                                Remove ×
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {(!selectedSector.recommendedMaterials || selectedSector.recommendedMaterials.length === 0) && (
                        <div style={{ gridColumn: '1 / -1', padding: '24px', textAlign: 'center', color: '#888', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#faf9f5', border: '1px dashed #d5d4cd' }}>
                          No sector recommended materials configured. Add materials from the catalog above to populate the frontend material gallery.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Sector Hygiene & Performance Compliance Testing Standards Table */}
                  <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)', marginTop: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <div>
                        <h3 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
                          Hygiene & Performance Compliance Standards ({selectedSector.hygieneAndPerformance?.length || 0})
                        </h3>
                        <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', margin: '4px 0 0 0' }}>
                          Certifications, resistance criteria & architectural compliance parameters displayed on the sector page.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddingHygieneRow(true)}
                        style={{
                          padding: '6px 12px',
                          background: '#1a1d19',
                          color: '#fff',
                          border: 'none',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          cursor: 'pointer',
                          letterSpacing: '0.05em',
                        }}
                      >
                        + Add Standard
                      </button>
                    </div>

                    {/* Add Inline Row */}
                    {isAddingHygieneRow && (
                      <div style={{ background: '#f8f7f2', padding: '16px', border: '1px solid #ddd', marginBottom: '16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: '10px', marginBottom: '10px' }}>
                          <div>
                            <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                              Performance Feature
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Bacterial & Microbe Resistance"
                              value={newHygieneForm.feature}
                              onChange={e => setNewHygieneForm(prev => ({ ...prev, feature: e.target.value }))}
                              style={{ width: '100%', boxSizing: 'border-box', padding: '6px 8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                              Test Standard / Certification
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. ISO 846 Class 0"
                              value={newHygieneForm.standard}
                              onChange={e => setNewHygieneForm(prev => ({ ...prev, standard: e.target.value }))}
                              style={{ width: '100%', boxSizing: 'border-box', padding: '6px 8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                              Architectural & Clinical Benefit
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Zero fungal & bacterial colony formation over 28-day continuous exposure."
                              value={newHygieneForm.benefit}
                              onChange={e => setNewHygieneForm(prev => ({ ...prev, benefit: e.target.value }))}
                              style={{ width: '100%', boxSizing: 'border-box', padding: '6px 8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}
                            />
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => setIsAddingHygieneRow(false)}
                            style={{ padding: '5px 12px', background: 'transparent', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', cursor: 'pointer' }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => addSectorHygieneRow(selectedSector.id, newHygieneForm.feature, newHygieneForm.standard, newHygieneForm.benefit)}
                            style={{ padding: '5px 14px', background: '#1a1d19', color: '#fff', border: 'none', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', cursor: 'pointer' }}
                          >
                            Save Standard
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Standards Table */}
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}>
                        <thead>
                          <tr style={{ background: '#f4f3ed', borderBottom: '1px solid #e0ded4', textAlign: 'left' }}>
                            <th style={{ padding: '8px 10px', textTransform: 'uppercase', color: '#555', width: '25%' }}>Performance Feature</th>
                            <th style={{ padding: '8px 10px', textTransform: 'uppercase', color: '#555', width: '25%' }}>Standard / Test</th>
                            <th style={{ padding: '8px 10px', textTransform: 'uppercase', color: '#555', width: '45%' }}>Architectural / Clinical Benefit</th>
                            <th style={{ padding: '8px 10px', width: '5%', textAlign: 'center' }}>Del</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(selectedSector.hygieneAndPerformance || []).map((row, rIdx) => (
                            <tr key={rIdx} style={{ borderBottom: '1px solid #eee' }}>
                              <td style={{ padding: '6px 8px' }}>
                                <input
                                  type="text"
                                  value={row.feature}
                                  onChange={e => updateSectorHygieneRow(selectedSector.id, rIdx, 'feature', e.target.value)}
                                  style={{ width: '100%', boxSizing: 'border-box', padding: '4px 6px', border: '1px solid #e5e4de', fontSize: '10px', fontFamily: 'Urbanist, sans-serif' }}
                                />
                              </td>
                              <td style={{ padding: '6px 8px' }}>
                                <input
                                  type="text"
                                  value={row.standard}
                                  onChange={e => updateSectorHygieneRow(selectedSector.id, rIdx, 'standard', e.target.value)}
                                  style={{ width: '100%', boxSizing: 'border-box', padding: '4px 6px', border: '1px solid #e5e4de', fontSize: '10px', fontFamily: 'Urbanist, sans-serif', fontWeight: 600 }}
                                />
                              </td>
                              <td style={{ padding: '6px 8px' }}>
                                <input
                                  type="text"
                                  value={row.benefit}
                                  onChange={e => updateSectorHygieneRow(selectedSector.id, rIdx, 'benefit', e.target.value)}
                                  style={{ width: '100%', boxSizing: 'border-box', padding: '4px 6px', border: '1px solid #e5e4de', fontSize: '10px', fontFamily: 'Urbanist, sans-serif' }}
                                />
                              </td>
                              <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => removeSectorHygieneRow(selectedSector.id, rIdx)}
                                  style={{ background: 'transparent', border: 'none', color: '#c62828', cursor: 'pointer', fontSize: '12px' }}
                                >
                                  ×
                                </button>
                              </td>
                            </tr>
                          ))}
                          {(!selectedSector.hygieneAndPerformance || selectedSector.hygieneAndPerformance.length === 0) && (
                            <tr>
                              <td colSpan={4} style={{ padding: '16px', textAlign: 'center', color: '#888' }}>
                                No hygiene or compliance test parameters configured for this sector.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB: PROJECTS & ARCHITECTURAL CASE STUDIES MANAGER
        ========================================================================= */}
        {activeTab === 'projects' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Built Work & Realised Interventions
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Architectural Projects & Case Studies ({localProjects.length})
                </h2>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <Link
                  href="/projects"
                  target="_blank"
                  style={{
                    padding: '8px 14px',
                    background: '#2a3029',
                    color: '#fff',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    textDecoration: 'none',
                    letterSpacing: '0.05em',
                  }}
                >
                  View /projects Gallery ↗
                </Link>
                <button
                  onClick={() => setIsAddingProject(true)}
                  style={{
                    padding: '8px 16px',
                    background: '#1a1d19',
                    color: '#fff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                  }}
                >
                  + Register New Case Study
                </button>
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div style={{ background: '#ffffff', padding: '16px 20px', border: '1px solid rgba(0,0,0,0.08)', marginBottom: '20px', display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <input
                  type="text"
                  placeholder="Search projects by title, location, architect or surface..."
                  value={projectSearchQuery}
                  onChange={e => setProjectSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '8px 12px',
                    border: '1px solid #ccc',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                {(['all', 'residential', 'hospitality', 'commercial', 'retail', 'healthcare'] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setProjectCategoryFilter(cat)}
                    style={{
                      padding: '6px 12px',
                      background: projectCategoryFilter === cat ? '#1a1d19' : '#f4f3ed',
                      color: projectCategoryFilter === cat ? '#fff' : '#444',
                      border: '1px solid',
                      borderColor: projectCategoryFilter === cat ? '#1a1d19' : '#ddd',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {cat === 'all' ? 'All Sectors' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal / In-page Form for Adding New Project */}
            {isAddingProject && (
              <div style={{ background: '#ffffff', padding: '24px', border: '2px solid #1a1d19', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #eee', paddingBottom: '12px' }}>
                  <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', margin: 0, fontWeight: 400 }}>
                    Register Architectural Case Study
                  </h3>
                  <button
                    onClick={() => setIsAddingProject(false)}
                    style={{ background: 'transparent', border: 'none', fontSize: '16px', cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Project Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Clinical precision & surgical hygiene"
                        value={newProjectForm.title}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, title: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Subtitle / Tagline
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Advanced Surgical Suite & Cleanroom Integration"
                        value={newProjectForm.subtitle}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, subtitle: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Typology / Category *
                      </label>
                      <select
                        value={newProjectForm.category}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, category: e.target.value as any }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                      >
                        <option value="residential">Residential</option>
                        <option value="hospitality">Hospitality</option>
                        <option value="commercial">Commercial</option>
                        <option value="retail">Retail</option>
                        <option value="healthcare">Healthcare (Hospitals & Clinics)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Location
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Hyderabad, Telangana"
                        value={newProjectForm.location}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, location: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Year Completed
                      </label>
                      <input
                        type="text"
                        placeholder="2024"
                        value={newProjectForm.year}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, year: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Architect / Studio
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Matrix Health Architects"
                        value={newProjectForm.architect}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, architect: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Scale / Area
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 4,200 sq.m Surgical Wing"
                        value={newProjectForm.area}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, area: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Featured Surface Material
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Noma / White Chalk"
                        value={newProjectForm.materialUsed}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, materialUsed: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Linked Material in Catalog
                      </label>
                      <select
                        value={newProjectForm.materialSlug}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, materialSlug: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', background: '#fff' }}
                      >
                        <option value="">Select Material...</option>
                        {localMaterials.map(m => (
                          <option key={m.slug} value={m.slug}>{m.name} ({m.collection})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Application Typology
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Scrub Sinks & Cleanroom Cladding"
                        value={newProjectForm.application}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, application: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                      Primary Installation Photography (URL or Media Asset)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder="/images/images/..."
                        value={newProjectForm.image}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, image: e.target.value }))}
                        style={{ flex: 1, padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                      <select
                        onChange={e => { if (e.target.value) setNewProjectForm(prev => ({ ...prev, image: e.target.value })); }}
                        value=""
                        style={{ padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                      >
                        <option value="">Select Media Asset...</option>
                        {mediaAssets.map(img => (
                          <option key={img} value={img}>{img.split('/').pop()}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                      Project Description & Narrative
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Comprehensive architectural narrative on spatial intent, client brief, and surface materiality..."
                      value={newProjectForm.description}
                      onChange={e => setNewProjectForm(prev => ({ ...prev, description: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'inherit', fontSize: '12px' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Architectural Challenge
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Spatial and technical hurdles faced during design & fabrication..."
                        value={newProjectForm.challenge}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, challenge: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'inherit', fontSize: '12px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Engineering & Material Solution
                      </label>
                      <textarea
                        rows={3}
                        placeholder="How Ace Spaces solid surfaces resolved the tolerances and performance criteria..."
                        value={newProjectForm.solution}
                        onChange={e => setNewProjectForm(prev => ({ ...prev, solution: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'inherit', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                      Technical Specifications (One per line as: Label: Value)
                    </label>
                    <textarea
                      rows={3}
                      placeholder={`Surface Material: Noma Solid Mineral\nHygiene Standard: ISO 846 Class 0\nJoinery Type: Inconspicuous Thermo-weld`}
                      value={newProjectForm.specs}
                      onChange={e => setNewProjectForm(prev => ({ ...prev, specs: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setIsAddingProject(false)}
                      style={{ padding: '8px 16px', background: 'transparent', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{ padding: '8px 20px', background: '#1a1d19', color: '#fff', border: 'none', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', cursor: 'pointer', textTransform: 'uppercase' }}
                    >
                      Publish Case Study
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Master-Detail Split Workspace */}
            <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
              {/* Left Column: Projects List */}
              <div style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)', maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
                <div style={{ padding: '12px 16px', background: '#f8f7f2', borderBottom: '1px solid #eee', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', color: '#666' }}>
                  Indexed Projects ({
                    localProjects.filter(p => {
                      const matchesCategory = projectCategoryFilter === 'all' || p.category === projectCategoryFilter;
                      const matchesQuery = !projectSearchQuery ||
                        p.title.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
                        p.location.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
                        p.architect.toLowerCase().includes(projectSearchQuery.toLowerCase());
                      return matchesCategory && matchesQuery;
                    }).length
                  })
                </div>
                <div>
                  {localProjects
                    .filter(p => {
                      const matchesCategory = projectCategoryFilter === 'all' || p.category === projectCategoryFilter;
                      const matchesQuery = !projectSearchQuery ||
                        p.title.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
                        p.location.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
                        p.architect.toLowerCase().includes(projectSearchQuery.toLowerCase());
                      return matchesCategory && matchesQuery;
                    })
                    .map(p => {
                      const isSelected = selectedProject?.slug === p.slug;
                      return (
                        <div
                          key={p.slug}
                          onClick={() => setSelectedProjectSlug(p.slug)}
                          style={{
                            padding: '14px 16px',
                            borderBottom: '1px solid #eee',
                            cursor: 'pointer',
                            background: isSelected ? '#f4f3ed' : '#ffffff',
                            borderLeft: isSelected ? '3px solid #1a1d19' : '3px solid transparent',
                            display: 'flex',
                            gap: '12px',
                            alignItems: 'center',
                          }}
                        >
                          <div style={{ width: '48px', height: '48px', position: 'relative', background: '#eee', flexShrink: 0, overflow: 'hidden' }}>
                            {p.image && isValidImageSrc(p.image) ? (
                              <Image src={p.image} alt={p.title} fill sizes="48px" style={{ objectFit: 'cover' }} />
                            ) : (
                              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: '9px', fontFamily: 'Urbanist, sans-serif' }}>
                                ARCH
                              </div>
                            )}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '14px', fontWeight: 600, color: '#1a1d19', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {p.title}
                            </div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', marginTop: '2px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                              <span style={{
                                textTransform: 'uppercase',
                                padding: '1px 5px',
                                background: p.category === 'healthcare' ? '#e6fffa' : '#f0efe9',
                                color: p.category === 'healthcare' ? '#0d9488' : '#555',
                                borderRadius: '2px',
                                fontSize: '8px',
                              }}>
                                {p.category}
                              </span>
                              <span>{p.location}</span>
                              <span>•</span>
                              <span>{p.year}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Right Column: Active Project Editor */}
              {selectedProject ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Top Bar with Quick Actions */}
                  <div style={{ background: '#ffffff', padding: '18px 24px', border: '1px solid rgba(0,0,0,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase' }}>
                        Selected Architectural Project
                      </div>
                      <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', fontWeight: 500, margin: '2px 0 0 0' }}>
                        {selectedProject.title}
                      </h3>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Link
                        href={`/projects/${selectedProject.slug}`}
                        target="_blank"
                        style={{
                          padding: '6px 12px',
                          background: '#2a3029',
                          color: '#fff',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          textDecoration: 'none',
                        }}
                      >
                        View Public Case Study ↗
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteProject(selectedProject.slug)}
                        style={{
                          padding: '6px 12px',
                          background: 'transparent',
                          border: '1px solid #c62828',
                          color: '#c62828',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        Delete Project ×
                      </button>
                    </div>
                  </div>

                  {/* Visual Photography Asset Card */}
                  <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                    <h4 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 14px 0', color: '#444' }}>
                      Project Hero Photography
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '20px', alignItems: 'center' }}>
                      <div style={{ width: '240px', height: '150px', position: 'relative', background: '#f5f5f0', border: '1px solid #ddd', overflow: 'hidden' }}>
                        {selectedProject.image && isValidImageSrc(selectedProject.image) ? (
                          <Image src={selectedProject.image} alt={selectedProject.title} fill sizes="240px" style={{ objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}>
                            No Hero Photo
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '3px' }}>
                            Image Path (or Pick from Media Library)
                          </label>
                          <input
                            type="text"
                            value={selectedProject.image}
                            onChange={e => updateProjectField(selectedProject.slug, 'image', e.target.value)}
                            style={{ width: '100%', boxSizing: 'border-box', padding: '6px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                          />
                        </div>
                        <div>
                          <select
                            onChange={e => { if (e.target.value) updateProjectField(selectedProject.slug, 'image', e.target.value); }}
                            value=""
                            style={{ padding: '6px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', background: '#fff' }}
                          >
                            <option value="">Pick from Uploaded Assets...</option>
                            {mediaAssets.map(img => (
                              <option key={img} value={img}>{img.split('/').pop()}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Core Information Card */}
                  <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                    <h4 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 16px 0', color: '#444' }}>
                      Spatial Typology & Project Identifiers
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Project Title
                        </label>
                        <input
                          type="text"
                          value={selectedProject.title}
                          onChange={e => updateProjectField(selectedProject.slug, 'title', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Subtitle / Spatial Subhead
                        </label>
                        <input
                          type="text"
                          value={selectedProject.subtitle}
                          onChange={e => updateProjectField(selectedProject.slug, 'subtitle', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Category / Architectural Typology
                        </label>
                        <select
                          value={selectedProject.category}
                          onChange={e => updateProjectField(selectedProject.slug, 'category', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        >
                          <option value="residential">Residential</option>
                          <option value="hospitality">Hospitality</option>
                          <option value="commercial">Commercial</option>
                          <option value="retail">Retail</option>
                          <option value="healthcare">Healthcare (Hospitals & Cleanrooms)</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Location
                        </label>
                        <input
                          type="text"
                          value={selectedProject.location}
                          onChange={e => updateProjectField(selectedProject.slug, 'location', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Year
                        </label>
                        <input
                          type="text"
                          value={selectedProject.year}
                          onChange={e => updateProjectField(selectedProject.slug, 'year', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Architectural Practice
                        </label>
                        <input
                          type="text"
                          value={selectedProject.architect}
                          onChange={e => updateProjectField(selectedProject.slug, 'architect', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Floor Area / Scope
                        </label>
                        <input
                          type="text"
                          value={selectedProject.area}
                          onChange={e => updateProjectField(selectedProject.slug, 'area', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Surface Specification & Catalog Link */}
                  <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                    <h4 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 16px 0', color: '#444' }}>
                      Surface Specification & Catalog Connectivity
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Material Display Name
                        </label>
                        <input
                          type="text"
                          value={selectedProject.materialUsed}
                          onChange={e => updateProjectField(selectedProject.slug, 'materialUsed', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Linked Catalog Material (/materials/[slug])
                        </label>
                        <select
                          value={selectedProject.materialSlug}
                          onChange={e => updateProjectField(selectedProject.slug, 'materialSlug', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        >
                          <option value="">Select Material...</option>
                          {localMaterials.map(m => (
                            <option key={m.slug} value={m.slug}>{m.name} ({m.collection})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Application Type
                        </label>
                        <input
                          type="text"
                          value={selectedProject.application}
                          onChange={e => updateProjectField(selectedProject.slug, 'application', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                        Fabrication & Joinery Techniques
                      </label>
                      <input
                        type="text"
                        value={selectedProject.fabrication}
                        onChange={e => updateProjectField(selectedProject.slug, 'fabrication', e.target.value)}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '7px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                      />
                    </div>
                  </div>

                  {/* Architectural Narrative, Challenge & Solution */}
                  <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                    <h4 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 16px 0', color: '#444' }}>
                      Architectural Case Study Narrative
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                          Executive Project Summary & Context
                        </label>
                        <textarea
                          rows={3}
                          value={selectedProject.description}
                          onChange={e => updateProjectField(selectedProject.slug, 'description', e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'inherit', fontSize: '12px' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                            Spatial & Structural Challenge
                          </label>
                          <textarea
                            rows={3}
                            value={selectedProject.challenge}
                            onChange={e => updateProjectField(selectedProject.slug, 'challenge', e.target.value)}
                            style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'inherit', fontSize: '12px' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#666', marginBottom: '4px' }}>
                            Engineering & Material Solution
                          </label>
                          <textarea
                            rows={3}
                            value={selectedProject.solution}
                            onChange={e => updateProjectField(selectedProject.slug, 'solution', e.target.value)}
                            style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'inherit', fontSize: '12px' }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Technical Specifications Table */}
                  <div style={{ background: '#ffffff', padding: '24px', border: '1px solid rgba(0,0,0,0.08)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h4 style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0, color: '#444' }}>
                        Technical Specifications Matrix ({selectedProject.specs?.length || 0})
                      </h4>
                      <button
                        type="button"
                        onClick={() => addProjectSpecRow(selectedProject.slug)}
                        style={{
                          padding: '4px 10px',
                          background: '#1a1d19',
                          color: '#fff',
                          border: 'none',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        + Add Spec Row
                      </button>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}>
                      <thead>
                        <tr style={{ background: '#f4f3ed', borderBottom: '1px solid #e0ded4', textAlign: 'left' }}>
                          <th style={{ padding: '8px 10px', textTransform: 'uppercase', color: '#555', width: '40%' }}>Parameter / Label</th>
                          <th style={{ padding: '8px 10px', textTransform: 'uppercase', color: '#555', width: '50%' }}>Specification Value</th>
                          <th style={{ padding: '8px 10px', width: '10%', textAlign: 'center' }}>Del</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedProject.specs || []).map((sp, sIdx) => (
                          <tr key={sIdx} style={{ borderBottom: '1px solid #eee' }}>
                            <td style={{ padding: '6px 8px' }}>
                              <input
                                type="text"
                                value={sp.label}
                                onChange={e => updateProjectSpec(selectedProject.slug, sIdx, 'label', e.target.value)}
                                style={{ width: '100%', boxSizing: 'border-box', padding: '4px 6px', border: '1px solid #e5e4de', fontSize: '10px', fontFamily: 'Urbanist, sans-serif' }}
                              />
                            </td>
                            <td style={{ padding: '6px 8px' }}>
                              <input
                                type="text"
                                value={sp.value}
                                onChange={e => updateProjectSpec(selectedProject.slug, sIdx, 'value', e.target.value)}
                                style={{ width: '100%', boxSizing: 'border-box', padding: '4px 6px', border: '1px solid #e5e4de', fontSize: '10px', fontFamily: 'Urbanist, sans-serif' }}
                              />
                            </td>
                            <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                              <button
                                type="button"
                                onClick={() => removeProjectSpecRow(selectedProject.slug, sIdx)}
                                style={{ background: 'transparent', border: 'none', color: '#c62828', cursor: 'pointer', fontSize: '12px' }}
                              >
                                ×
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div style={{ background: '#ffffff', padding: '40px', border: '1px solid rgba(0,0,0,0.08)', textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '18px', color: '#788078' }}>
                    Select an architectural case study from the left index to edit its narrative, typology, and specifications.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 6: JOURNAL ESSAYS & ARTICLES MANAGER
        ========================================================================= */}
        {activeTab === 'journal' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Editorial & Spatial Publications
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Journal Essays & Research Notes ({localJournalArticles.length})
                </h2>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <Link
                  href="/journal"
                  target="_blank"
                  style={{
                    padding: '8px 14px',
                    background: '#2a3029',
                    color: '#fff',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    textDecoration: 'none',
                  }}
                >
                  View Journal Page ↗
                </Link>
                <button
                  onClick={() => setIsAddingJournal(true)}
                  style={{
                    padding: '8px 16px',
                    background: '#1a1d19',
                    color: '#fff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  + Write New Essay
                </button>
              </div>
            </div>

            {/* Create Essay Modal */}
            {isAddingJournal && (
              <div style={{
                background: '#ffffff',
                padding: '28px',
                border: '2px solid #1a1d19',
                marginBottom: '28px',
                boxShadow: '0 12px 36px rgba(0,0,0,0.08)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #eee', paddingBottom: '12px' }}>
                  <div>
                    <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078' }}>Editorial Dispatch</span>
                    <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', margin: '2px 0 0 0' }}>Create New Architectural Essay</h3>
                  </div>
                  <button onClick={() => setIsAddingJournal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '20px' }}>×</button>
                </div>

                <form onSubmit={handleCreateJournal} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Essay Title (Primary Headline)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. The optics of translucent mineral surfaces in ambient light."
                      value={newJournalForm.title}
                      onChange={e => setNewJournalForm(prev => ({ ...prev, title: e.target.value }))}
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid #ccc', fontFamily: 'var(--serif, serif)', fontSize: '16px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Category / Topic
                    </label>
                    <select
                      value={newJournalForm.category}
                      onChange={e => setNewJournalForm(prev => ({ ...prev, category: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                    >
                      <option value="Material Knowledge">Material Knowledge</option>
                      <option value="Fabrication">Fabrication</option>
                      <option value="Spatial Essays">Spatial Essays</option>
                      <option value="Optical Studies">Optical Studies</option>
                      <option value="Sustainable Practice">Sustainable Practice</option>
                      <option value="Architecture">Architecture</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Publication Date & Read Time
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder="e.g. August 2026"
                        value={newJournalForm.date}
                        onChange={e => setNewJournalForm(prev => ({ ...prev, date: e.target.value }))}
                        style={{ flex: 1, padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                      />
                      <input
                        type="text"
                        placeholder="e.g. 05 min read"
                        value={newJournalForm.readTime}
                        onChange={e => setNewJournalForm(prev => ({ ...prev, readTime: e.target.value }))}
                        style={{ width: '120px', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                      />
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Hero Image Path (select from library or enter URL)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        value={newJournalForm.image}
                        onChange={e => setNewJournalForm(prev => ({ ...prev, image: e.target.value }))}
                        style={{ flex: 1, padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                      />
                      <select
                        onChange={e => { if (e.target.value) setNewJournalForm(prev => ({ ...prev, image: e.target.value })); }}
                        value=""
                        style={{ padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#f8f7f2' }}
                      >
                        <option value="">Choose Existing Image...</option>
                        {mediaAssets.map(img => (
                          <option key={img} value={img}>{img.split('/').pop()}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Multiple Gallery Photos for New Essay */}
                  <div style={{ gridColumn: '1 / -1', background: '#faf9f5', border: '1px solid #e5e4de', padding: '14px', borderRadius: '2px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#1a1d19', fontWeight: 600 }}>
                        Multiple Gallery Photos ({newJournalForm.galleryImages.length})
                      </label>
                      <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                        Add multiple photos for this article
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                      <input
                        type="text"
                        id="new-gallery-photo-input"
                        placeholder="Paste image path (e.g. /images/images/... or https://...)"
                        style={{ flex: 1, padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = (e.currentTarget as HTMLInputElement).value.trim();
                            if (val && !newJournalForm.galleryImages.includes(val)) {
                              setNewJournalForm(prev => ({ ...prev, galleryImages: [...prev.galleryImages, val] }));
                              (e.currentTarget as HTMLInputElement).value = '';
                            }
                          }
                        }}
                      />
                      <select
                        onChange={e => {
                          if (e.target.value && !newJournalForm.galleryImages.includes(e.target.value)) {
                            setNewJournalForm(prev => ({ ...prev, galleryImages: [...prev.galleryImages, e.target.value] }));
                          }
                          e.target.value = '';
                        }}
                        defaultValue=""
                        style={{ padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                      >
                        <option value="">+ Pick from Library...</option>
                        {mediaAssets.map(img => (
                          <option key={img} value={img}>{img.split('/').pop()}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('new-gallery-photo-input') as HTMLInputElement;
                          if (el && el.value.trim() && !newJournalForm.galleryImages.includes(el.value.trim())) {
                            setNewJournalForm(prev => ({ ...prev, galleryImages: [...prev.galleryImages, el.value.trim()] }));
                            el.value = '';
                          }
                        }}
                        style={{ padding: '8px 14px', background: '#1a1d19', color: '#fff', border: 'none', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', cursor: 'pointer' }}
                      >
                        + Add Photo
                      </button>
                    </div>

                    {/* Preview of added photos */}
                    {newJournalForm.galleryImages.length > 0 && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {newJournalForm.galleryImages.map((img, idx) => (
                          <div
                            key={idx}
                            style={{
                              position: 'relative',
                              width: '64px',
                              height: '64px',
                              border: '1px solid #ddd',
                              borderRadius: '2px',
                              overflow: 'hidden',
                              background: '#222',
                            }}
                          >
                            <Image src={img} alt={`Gallery ${idx + 1}`} fill sizes="64px" style={{ objectFit: 'cover' }} />
                            <button
                              type="button"
                              onClick={() => setNewJournalForm(prev => ({ ...prev, galleryImages: prev.galleryImages.filter((_, i) => i !== idx) }))}
                              style={{
                                position: 'absolute',
                                top: 2,
                                right: 2,
                                width: '16px',
                                height: '16px',
                                background: 'rgba(0,0,0,0.8)',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '50%',
                                fontSize: '10px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: 0,
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Lead Summary
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Brief overview summarizing the core architectural observation..."
                      value={newJournalForm.summary}
                      onChange={e => setNewJournalForm(prev => ({ ...prev, summary: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', lineHeight: 1.5 }}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Full Essay Text (separate paragraphs with blank lines)
                    </label>
                    <textarea
                      rows={6}
                      value={newJournalForm.content}
                      onChange={e => setNewJournalForm(prev => ({ ...prev, content: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', lineHeight: 1.6 }}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Architectural Pull Quote (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Notable highlight quote rendered with large serif typography..."
                      value={newJournalForm.quote}
                      onChange={e => setNewJournalForm(prev => ({ ...prev, quote: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'var(--serif, serif)', fontSize: '13px', fontStyle: 'italic' }}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                    <button
                      type="button"
                      onClick={() => setIsAddingJournal(false)}
                      style={{ padding: '8px 16px', background: 'transparent', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{ padding: '8px 20px', background: '#1a1d19', color: '#fff', border: 'none', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', cursor: 'pointer' }}
                    >
                      Publish Essay to Journal →
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Main 2-column layout: Essay List & Editor */}
            <div className="admin-two-col" style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '24px' }}>
              {/* Essay List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="Filter essays by title or category..."
                  value={journalSearchQuery}
                  onChange={e => setJournalSearchQuery(e.target.value)}
                  style={{ padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '720px', overflowY: 'auto', paddingRight: '4px' }}>
                  {localJournalArticles
                    .filter(j => {
                      const q = journalSearchQuery.toLowerCase();
                      return !q || j.title.toLowerCase().includes(q) || j.category.toLowerCase().includes(q);
                    })
                    .map((essay, idx) => (
                      <div
                        key={essay.slug}
                        onClick={() => setSelectedJournalSlug(essay.slug)}
                        style={{
                          background: selectedJournalSlug === essay.slug ? '#1a1d19' : '#ffffff',
                          color: selectedJournalSlug === essay.slug ? '#ffffff' : '#1a1d19',
                          padding: '14px',
                          border: '1px solid rgba(0,0,0,0.08)',
                          cursor: 'pointer',
                          display: 'flex',
                          gap: '12px',
                          alignItems: 'center',
                        }}
                      >
                        <div style={{ width: '48px', height: '48px', position: 'relative', flexShrink: 0, background: '#222' }}>
                          {essay.image && (
                            <Image
                              src={essay.image}
                              alt={essay.title}
                              fill
                              sizes="48px"
                              style={{ objectFit: 'cover' }}
                            />
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontFamily: 'Urbanist, sans-serif',
                            fontSize: '9px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.08em',
                            color: selectedJournalSlug === essay.slug ? '#9ca59b' : '#788078',
                          }}>
                            {essay.category} · {essay.date}
                          </div>
                          <div style={{
                            fontFamily: 'var(--serif, serif)',
                            fontSize: '13px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginTop: '2px',
                          }}>
                            {essay.title}
                          </div>
                          <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: selectedJournalSlug === essay.slug ? '#c2cdc2' : '#889088' }}>
                            {essay.readTime} · {essay.author}
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }} onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => moveJournalArticle(idx, 'up')}
                            disabled={idx === 0}
                            style={{ background: 'transparent', border: 'none', color: selectedJournalSlug === essay.slug ? '#fff' : '#444', cursor: 'pointer', fontSize: '9px' }}
                          >
                            ▲
                          </button>
                          <button
                            onClick={() => moveJournalArticle(idx, 'down')}
                            disabled={idx === localJournalArticles.length - 1}
                            style={{ background: 'transparent', border: 'none', color: selectedJournalSlug === essay.slug ? '#fff' : '#444', cursor: 'pointer', fontSize: '9px' }}
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Active Essay Editor */}
              {selectedJournal && (
                <div style={{ background: '#ffffff', padding: '28px', border: '1px solid rgba(0,0,0,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid #f0efe8' }}>
                    <div>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase' }}>
                        Editing Publication ({selectedJournal.slug})
                      </div>
                      <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '18px', margin: '4px 0 0 0' }}>
                        {selectedJournal.title}
                      </h3>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Link
                        href="/journal"
                        target="_blank"
                        style={{
                          padding: '6px 12px',
                          background: '#f0efe8',
                          color: '#1a1d19',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          textDecoration: 'none',
                        }}
                      >
                        View On Site ↗
                      </Link>
                      <button
                        onClick={() => deleteJournalArticle(selectedJournal.slug)}
                        style={{
                          background: 'transparent',
                          border: '1px solid #e57373',
                          color: '#d32f2f',
                          padding: '6px 12px',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        Delete Essay
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Headline / Title
                      </label>
                      <input
                        type="text"
                        value={selectedJournal.title}
                        onChange={e => updateJournalField(selectedJournal.slug, 'title', e.target.value)}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '16px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Category
                      </label>
                      <input
                        type="text"
                        value={selectedJournal.category}
                        onChange={e => updateJournalField(selectedJournal.slug, 'category', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Publication Date & Read Time
                      </label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          value={selectedJournal.date}
                          onChange={e => updateJournalField(selectedJournal.slug, 'date', e.target.value)}
                          style={{ flex: 1, padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                        <input
                          type="text"
                          value={selectedJournal.readTime}
                          onChange={e => updateJournalField(selectedJournal.slug, 'readTime', e.target.value)}
                          style={{ width: '120px', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Author / Spatial Unit
                      </label>
                      <input
                        type="text"
                        value={selectedJournal.author}
                        onChange={e => updateJournalField(selectedJournal.slug, 'author', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Hero Image Path
                      </label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          value={selectedJournal.image}
                          onChange={e => updateJournalField(selectedJournal.slug, 'image', e.target.value)}
                          style={{ flex: 1, padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                        />
                        <select
                          onChange={e => { if (e.target.value) updateJournalField(selectedJournal.slug, 'image', e.target.value); }}
                          value=""
                          style={{ padding: '8px 10px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', background: '#f8f7f2' }}
                        >
                          <option value="">Pick Asset...</option>
                          {mediaAssets.map(img => (
                            <option key={img} value={img}>{img.split('/').pop()}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Lead Summary
                      </label>
                      <textarea
                        rows={2}
                        value={selectedJournal.summary}
                        onChange={e => updateJournalField(selectedJournal.slug, 'summary', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', lineHeight: 1.5 }}
                      />
                    </div>

                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Pull Quote (Editorial Accent)
                      </label>
                      <input
                        type="text"
                        value={selectedJournal.quote || ''}
                        onChange={e => updateJournalField(selectedJournal.slug, 'quote', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '13px', fontStyle: 'italic' }}
                      />
                    </div>

                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Full Article Paragraphs (separate paragraphs with blank lines)
                      </label>
                      <textarea
                        rows={8}
                        value={selectedJournal.content?.join('\n\n') || ''}
                        onChange={e => updateJournalField(selectedJournal.slug, 'content', e.target.value.split('\n\n').map(p => p.trim()).filter(Boolean))}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', lineHeight: 1.6 }}
                      />
                    </div>

                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Key Takeaways (comma separated)
                      </label>
                      <input
                        type="text"
                        value={selectedJournal.takeaways?.join(', ') || ''}
                        onChange={e => updateJournalField(selectedJournal.slug, 'takeaways', e.target.value.split(',').map(t => t.trim()).filter(Boolean))}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}
                      />
                    </div>
                  </div>

                  {/* ======================================================== */}
                  {/* MULTIPLE PHOTOS / ARTICLE GALLERY MANAGEMENT             */}
                  {/* ======================================================== */}
                  <div style={{ marginTop: '28px', borderTop: '2px solid #1a1d19', paddingTop: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                          Visual Documentation &amp; Monograph
                        </div>
                        <h4 style={{ fontFamily: 'var(--serif, serif)', fontSize: '18px', fontWeight: 500, margin: '2px 0 0 0', color: '#1a1d19' }}>
                          Article Photo Gallery ({(selectedJournal.galleryImages || []).length} Photos)
                        </h4>
                      </div>
                      <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#687268' }}>
                        Visible on essay page &amp; interactive modal
                      </span>
                    </div>

                    {/* Current Photos Grid */}
                    {selectedJournal.galleryImages && selectedJournal.galleryImages.length > 0 ? (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                          gap: '14px',
                          marginBottom: '20px',
                        }}
                      >
                        {selectedJournal.galleryImages.map((photoUrl, pIdx) => (
                          <div
                            key={`${photoUrl}-${pIdx}`}
                            style={{
                              background: '#faf9f5',
                              border: '1px solid #e2dfd5',
                              borderRadius: '2px',
                              overflow: 'hidden',
                              display: 'flex',
                              flexDirection: 'column',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                            }}
                          >
                            <div style={{ position: 'relative', height: '130px', background: '#1a1d19' }}>
                              <Image
                                src={photoUrl}
                                alt={`Gallery Photo ${pIdx + 1}`}
                                fill
                                sizes="220px"
                                style={{ objectFit: 'cover' }}
                              />
                              <span
                                style={{
                                  position: 'absolute',
                                  top: '8px',
                                  left: '8px',
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '9px',
                                  background: 'rgba(20,23,19,0.85)',
                                  color: '#fff',
                                  padding: '2px 6px',
                                  borderRadius: '2px',
                                  letterSpacing: '0.06em',
                                }}
                              >
                                FIG. {String(pIdx + 1).padStart(2, '0')}
                              </span>
                              {selectedJournal.image === photoUrl && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: '8px',
                                    right: '8px',
                                    fontFamily: 'Urbanist, sans-serif',
                                    fontSize: '9px',
                                    background: '#73c991',
                                    color: '#1a1d19',
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: '2px',
                                  }}
                                >
                                  HERO
                                </span>
                              )}
                            </div>

                            <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, justifyContent: 'space-between' }}>
                              <span
                                title={photoUrl}
                                style={{
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '10px',
                                  color: '#555',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {photoUrl.split('/').pop()}
                              </span>

                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', borderTop: '1px solid #eee', paddingTop: '8px' }}>
                                <div style={{ display: 'flex', gap: '3px' }}>
                                  <button
                                    type="button"
                                    disabled={pIdx === 0}
                                    onClick={() => {
                                      const arr = [...(selectedJournal.galleryImages || [])];
                                      const temp = arr[pIdx];
                                      arr[pIdx] = arr[pIdx - 1];
                                      arr[pIdx - 1] = temp;
                                      updateJournalField(selectedJournal.slug, 'galleryImages', arr);
                                    }}
                                    title="Move Left"
                                    style={{
                                      padding: '3px 7px',
                                      background: pIdx === 0 ? '#eee' : '#fff',
                                      border: '1px solid #ccc',
                                      fontSize: '10px',
                                      cursor: pIdx === 0 ? 'not-allowed' : 'pointer',
                                    }}
                                  >
                                    ◀
                                  </button>
                                  <button
                                    type="button"
                                    disabled={pIdx === (selectedJournal.galleryImages || []).length - 1}
                                    onClick={() => {
                                      const arr = [...(selectedJournal.galleryImages || [])];
                                      const temp = arr[pIdx];
                                      arr[pIdx] = arr[pIdx + 1];
                                      arr[pIdx + 1] = temp;
                                      updateJournalField(selectedJournal.slug, 'galleryImages', arr);
                                    }}
                                    title="Move Right"
                                    style={{
                                      padding: '3px 7px',
                                      background: pIdx === (selectedJournal.galleryImages || []).length - 1 ? '#eee' : '#fff',
                                      border: '1px solid #ccc',
                                      fontSize: '10px',
                                      cursor: pIdx === (selectedJournal.galleryImages || []).length - 1 ? 'not-allowed' : 'pointer',
                                    }}
                                  >
                                    ▶
                                  </button>
                                </div>

                                <div style={{ display: 'flex', gap: '4px' }}>
                                  {selectedJournal.image !== photoUrl && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateJournalField(selectedJournal.slug, 'image', photoUrl);
                                        showToast('✓ Set as article hero image', 'success');
                                      }}
                                      title="Set as Hero Cover Image"
                                      style={{
                                        padding: '3px 6px',
                                        background: '#fff',
                                        border: '1px solid #ccc',
                                        fontFamily: 'Urbanist, sans-serif',
                                        fontSize: '9px',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      Make Hero
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const arr = (selectedJournal.galleryImages || []).filter((_, i) => i !== pIdx);
                                      updateJournalField(selectedJournal.slug, 'galleryImages', arr.length > 0 ? arr : undefined);
                                      showToast('Photo removed from article gallery.', 'info');
                                    }}
                                    title="Remove Photo"
                                    style={{
                                      padding: '3px 7px',
                                      background: '#ffebee',
                                      color: '#c62828',
                                      border: '1px solid #ffcdd2',
                                      fontSize: '10px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        style={{
                          background: '#faf9f5',
                          border: '1px dashed #ccc',
                          padding: '24px',
                          textAlign: 'center',
                          marginBottom: '16px',
                        }}
                      >
                        <div style={{ fontSize: '24px', marginBottom: '6px' }}>📷</div>
                        <div style={{ fontFamily: 'Manrope, sans-serif', fontSize: '13px', fontWeight: 600, color: '#1a1d19' }}>
                          No gallery photos attached yet
                        </div>
                        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', marginTop: '2px' }}>
                          Add photos below to create an architectural monograph gallery for this essay.
                        </div>
                      </div>
                    )}

                    {/* Add Photo Tools */}
                    <div style={{ background: '#f8f7f2', border: '1px solid #e0ded6', padding: '16px', borderRadius: '2px' }}>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#1a1d19', fontWeight: 600, marginBottom: '8px' }}>
                        + Add Photo to Article Gallery
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                        <input
                          type="text"
                          id={`add-gallery-single-${selectedJournal.slug}`}
                          placeholder="Paste image URL or path (/images/images/...)"
                          style={{ flex: 1, minWidth: '220px', padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const input = e.currentTarget as HTMLInputElement;
                              const val = input.value.trim();
                              if (val) {
                                const current = selectedJournal.galleryImages || [];
                                if (!current.includes(val)) {
                                  updateJournalField(selectedJournal.slug, 'galleryImages', [...current, val]);
                                  input.value = '';
                                  showToast('✓ Photo added to article gallery', 'success');
                                }
                              }
                            }
                          }}
                        />

                        <select
                          onChange={e => {
                            if (e.target.value) {
                              const current = selectedJournal.galleryImages || [];
                              if (!current.includes(e.target.value)) {
                                updateJournalField(selectedJournal.slug, 'galleryImages', [...current, e.target.value]);
                                showToast('✓ Photo added from library', 'success');
                              }
                            }
                            e.target.value = '';
                          }}
                          defaultValue=""
                          style={{ padding: '8px 12px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        >
                          <option value="">Choose from Media Assets...</option>
                          {mediaAssets.map(img => (
                            <option key={img} value={img}>{img.split('/').pop()}</option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            const input = document.getElementById(`add-gallery-single-${selectedJournal.slug}`) as HTMLInputElement;
                            if (input && input.value.trim()) {
                              const val = input.value.trim();
                              const current = selectedJournal.galleryImages || [];
                              if (!current.includes(val)) {
                                updateJournalField(selectedJournal.slug, 'galleryImages', [...current, val]);
                                input.value = '';
                                showToast('✓ Photo added to article gallery', 'success');
                              }
                            }
                          }}
                          style={{
                            padding: '8px 16px',
                            background: '#1a1d19',
                            color: '#fff',
                            border: 'none',
                            fontFamily: 'Urbanist, sans-serif',
                            fontSize: '11px',
                            cursor: 'pointer',
                          }}
                        >
                          + Add Photo
                        </button>
                      </div>

                      {/* Bulk Add Photos Option */}
                      <details style={{ marginTop: '8px', fontSize: '11px', fontFamily: 'Urbanist, sans-serif' }}>
                        <summary style={{ cursor: 'pointer', color: '#687268' }}>
                          Bulk Add Multiple Photos (Paste multiple URLs)
                        </summary>
                        <div style={{ marginTop: '8px' }}>
                          <textarea
                            id={`add-gallery-bulk-${selectedJournal.slug}`}
                            rows={3}
                            placeholder="Paste multiple image URLs (one per line, or comma separated)"
                            style={{ width: '100%', padding: '8px 10px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const textarea = document.getElementById(`add-gallery-bulk-${selectedJournal.slug}`) as HTMLInputElement;
                              if (textarea && textarea.value.trim()) {
                                const newUrls = textarea.value
                                  .split(/[\n,]+/)
                                  .map(s => s.trim())
                                  .filter(Boolean);
                                const current = selectedJournal.galleryImages || [];
                                const combined = Array.from(new Set([...current, ...newUrls]));
                                updateJournalField(selectedJournal.slug, 'galleryImages', combined);
                                textarea.value = '';
                                showToast(`✓ Added ${combined.length - current.length} new photos to gallery`, 'success');
                              }
                            }}
                            style={{
                              marginTop: '6px',
                              padding: '6px 14px',
                              background: '#2a3029',
                              color: '#fff',
                              border: 'none',
                              fontFamily: 'Urbanist, sans-serif',
                              fontSize: '10px',
                              cursor: 'pointer',
                            }}
                          >
                            Add All Photos →
                          </button>
                        </div>
                      </details>
                    </div>
                  </div>

                  {/* Visual Preview Card */}
                  <div style={{ marginTop: '24px', borderTop: '1px solid #eee', paddingTop: '16px' }}>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', marginBottom: '10px' }}>
                      Journal Card Preview (as shown in /journal grid)
                    </div>
                    <div style={{ maxWidth: '420px', background: '#ffffff', border: '1px solid var(--line, #e2dfd5)', padding: '20px' }}>
                      <div style={{ width: '100%', height: '140px', position: 'relative', background: '#333', marginBottom: '14px' }}>
                        {selectedJournal.image && (
                          <Image
                            src={selectedJournal.image}
                            alt={selectedJournal.title}
                            fill
                            sizes="420px"
                            style={{ objectFit: 'cover' }}
                          />
                        )}
                      </div>
                      <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase' }}>
                        {selectedJournal.category} · {selectedJournal.date}
                      </div>
                      <h4 style={{ fontFamily: 'var(--serif, serif)', fontSize: '17px', margin: '6px 0 8px 0', lineHeight: 1.3 }}>
                        {selectedJournal.title}
                      </h4>
                      <p style={{ fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: '#555', lineHeight: 1.5, margin: 0 }}>
                        {selectedJournal.summary}
                      </p>
                      <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #f0efe8', display: 'flex', justifyContent: 'space-between', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#888' }}>
                        <span>{selectedJournal.readTime}</span>
                        <span>Read Essay ↗</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 8: STUDIO STORY, FAMILY PHOTO & ABOUT PAGE MANAGER
        ========================================================================= */}
        {activeTab === 'about' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Foundry Lineage & Brand Identity
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Studio Story, Family Photo & Architectural Philosophy
                </h2>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#687068', margin: '6px 0 0 0' }}>
                  Manage the company team photo, mission manifesto, 6 architectural pillars, and Bangalore workshop story live on <code style={{ color: '#1a1d19' }}>/about</code>.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <Link
                  href="/about"
                  target="_blank"
                  style={{
                    padding: '8px 14px',
                    background: '#f0efe8',
                    color: '#1a1d19',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    border: '1px solid rgba(0,0,0,0.1)',
                  }}
                >
                  <span>View Public /about ↗</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Reset Studio Story & About Page to factory defaults?')) {
                      setLocalAboutContent(defaultAboutContent);
                      showToast('Reverted About content to factory defaults. Click Save to persist.', 'info');
                    }
                  }}
                  style={{
                    padding: '8px 14px',
                    background: 'transparent',
                    border: '1px solid #ccc',
                    color: '#555',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  ↺ Reset Defaults
                </button>
                <button
                  onClick={handleSaveAbout}
                  disabled={isContextLoading}
                  style={{
                    padding: '8px 18px',
                    background: '#1a1d19',
                    color: '#ffffff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: isContextLoading ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>💾</span>
                  <span>{isContextLoading ? 'Saving...' : 'Save Studio Story & Push Live ✓'}</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* SECTION 1: COMPANY FAMILY PHOTO */}
              <div style={{ background: '#ffffff', padding: '28px', border: '1px solid rgba(0,0,0,0.08)' }}>
                <div style={{ borderBottom: '1px solid #f0efe8', paddingBottom: '14px', marginBottom: '20px' }}>
                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Chapter 00 • Visual Lineage & Leadership
                  </div>
                  <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', margin: '4px 0 0 0', fontWeight: 400 }}>
                    Company Family & Craft Team Photo
                  </h3>
                  <p style={{ fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: '#555', margin: '4px 0 0 0' }}>
                    Featured prominently on the About page header, representing the founders and master craftsmen behind Ace Spaces.
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '24px', alignItems: 'start' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Family Photo URL
                      </label>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                        <input
                          type="text"
                          value={safeAbout.familyPhotoUrl || ''}
                          onChange={e => updateAboutField('familyPhotoUrl', e.target.value)}
                          placeholder="/images/about/company-family.jpg"
                          style={{ flex: 1, padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                        <select
                          value=""
                          onChange={e => { if (e.target.value) updateAboutField('familyPhotoUrl', e.target.value); }}
                          style={{ padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#f8f7f2' }}
                        >
                          <option value="">Media Asset...</option>
                          {mediaAssets.map(img => (
                            <option key={`about-fam-${img}`} value={img}>{img.split('/').pop()}</option>
                          ))}
                        </select>
                      </div>

                      {/* Direct Upload Trigger */}
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: '#f0efe8', border: '1px solid #ddd', cursor: 'pointer', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}>
                        <span>📁</span>
                        <span>Upload New Family Photo from Computer</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const url = await uploadImageFile(file);
                              if (url) {
                                updateAboutField('familyPhotoUrl', url);
                                showToast('✓ Family photo uploaded and updated!', 'success');
                              }
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Photo Headline / Caption
                      </label>
                      <input
                        type="text"
                        value={safeAbout.familyPhotoCaption || ''}
                        onChange={e => updateAboutField('familyPhotoCaption', e.target.value)}
                        placeholder="Ace Spaces Foundry & Craft Team"
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Subtitle / Location Narrative
                      </label>
                      <input
                        type="text"
                        value={safeAbout.familyPhotoSubtitle || ''}
                        onChange={e => updateAboutField('familyPhotoSubtitle', e.target.value)}
                        placeholder="The artisanal hands behind continuous monolithic mineral architecture in Bengaluru"
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  {/* Photo Live Preview Frame */}
                  <div style={{ background: '#faf9f6', padding: '16px', border: '1px solid #e5e4de' }}>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', marginBottom: '10px' }}>
                      Live Header Preview on /about
                    </div>
                    <div style={{ position: 'relative', width: '100%', height: '240px', background: '#1a1d19', overflow: 'hidden', border: '1px solid #ddd' }}>
                      {safeAbout.familyPhotoUrl ? (
                        <img
                          src={safeAbout.familyPhotoUrl}
                          alt="Company Family"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                        />
                      ) : (
                        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                          No image selected
                        </div>
                      )}
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '12px', background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 100%)', color: '#fff' }}>
                        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 600 }}>
                          {safeAbout.familyPhotoCaption || 'Ace Spaces Foundry & Craft Team'}
                        </div>
                        <div style={{ fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: '#ccc', marginTop: '2px' }}>
                          {safeAbout.familyPhotoSubtitle || 'Artisanal team in Bengaluru'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: CHAPTER 01 MISSION MANIFESTO */}
              <div style={{ background: '#ffffff', padding: '28px', border: '1px solid rgba(0,0,0,0.08)' }}>
                <div style={{ borderBottom: '1px solid #f0efe8', paddingBottom: '14px', marginBottom: '20px' }}>
                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Chapter 01 • Founding Manifesto
                  </div>
                  <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', margin: '4px 0 0 0', fontWeight: 400 }}>
                    Mission & Origin Story
                  </h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                  <div style={{ background: '#fcfbf8', border: '1px solid #eae6de', padding: '16px', borderRadius: '4px' }}>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#1a1d19', fontWeight: 600, marginBottom: '12px' }}>
                      ★ Atelier Core Vision & Manifesto Banner
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                          Manifesto Headline
                        </label>
                        <input
                          type="text"
                          value={safeAbout.manifestoHeadline || ''}
                          onChange={e => updateAboutField('manifestoHeadline', e.target.value)}
                          placeholder="From material to masterpiece — we engineer possibilities into form."
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '15px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                          Manifesto Lead Narrative
                        </label>
                        <textarea
                          rows={2}
                          value={safeAbout.manifestoLead || ''}
                          onChange={e => updateAboutField('manifestoLead', e.target.value)}
                          placeholder="At Ace Spaces, we bring together premium solid-surface materials, precision engineering, and bespoke fabrication to transform ambitious ideas into exceptional spaces."
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'system-ui, sans-serif', fontSize: '12px', lineHeight: 1.5 }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                          Manifesto Subtext / Core Commitment
                        </label>
                        <input
                          type="text"
                          value={safeAbout.manifestoSub || ''}
                          onChange={e => updateAboutField('manifestoSub', e.target.value)}
                          placeholder="Every detail is considered. Every dimension matters. Every creation is built around your vision."
                          style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Chapter Headline Title
                    </label>
                    <input
                      type="text"
                      value={safeAbout.chapter1Title || ''}
                      onChange={e => updateAboutField('chapter1Title', e.target.value)}
                      placeholder="Built on obsession."
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '16px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Manifesto Narrative (Opening Statement)
                    </label>
                    <textarea
                      rows={4}
                      value={safeAbout.chapter1Narrative || ''}
                      onChange={e => updateAboutField('chapter1Narrative', e.target.value)}
                      placeholder="From material to masterpiece — we engineer possibilities into form. At Ace Spaces, we bring together premium solid-surface materials, precision engineering, and bespoke fabrication to transform ambitious ideas into exceptional spaces..."
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #ddd', fontFamily: 'system-ui, sans-serif', fontSize: '13px', lineHeight: 1.6 }}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: CHAPTER 02 PHILOSOPHY PILLARS */}
              <div style={{ background: '#ffffff', padding: '28px', border: '1px solid rgba(0,0,0,0.08)' }}>
                <div style={{ borderBottom: '1px solid #f0efe8', paddingBottom: '14px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Chapter 02 • Core Philosophy
                    </div>
                    <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', margin: '4px 0 0 0', fontWeight: 400 }}>
                      The 6 Architectural Philosophy Pillars
                    </h3>
                  </div>
                  <div style={{ maxWidth: '320px', width: '100%' }}>
                    <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                      Section Heading
                    </label>
                    <input
                      type="text"
                      value={safeAbout.chapter2Title || ''}
                      onChange={e => updateAboutField('chapter2Title', e.target.value)}
                      placeholder="What we stand for."
                      style={{ width: '100%', padding: '6px 10px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
                  {((safeAbout.pillars && safeAbout.pillars.length >= 6)
                    ? safeAbout.pillars
                    : (defaultAboutContent.pillars || [])
                  ).map((pillar, idx) => (
                    <div
                      key={`about-pillar-${idx}`}
                      style={{
                        background: '#faf9f6',
                        padding: '20px',
                        border: '1px solid #e5e4de',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 700, color: '#1a1d19', background: '#e5e4de', padding: '2px 8px' }}>
                          Pillar {pillar.number || `0${idx + 1}`}
                        </span>
                        <input
                          type="text"
                          value={pillar.number || `0${idx + 1}`}
                          onChange={e => updateAboutPillar(idx, 'number', e.target.value)}
                          style={{ width: '45px', padding: '4px 6px', border: '1px solid #ccc', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', textAlign: 'center' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#788078', marginBottom: '3px' }}>
                          Pillar Title
                        </label>
                        <input
                          type="text"
                          value={pillar.title || ''}
                          onChange={e => updateAboutPillar(idx, 'title', e.target.value)}
                          placeholder="Pillar Title"
                          style={{ width: '100%', padding: '6px 10px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '14px', background: '#fff' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#788078', marginBottom: '3px' }}>
                          Subtitle / Essence Quote
                        </label>
                        <input
                          type="text"
                          value={pillar.quote || ''}
                          onChange={e => updateAboutPillar(idx, 'quote', e.target.value)}
                          placeholder="e.g. Dissolving the Joint"
                          style={{ width: '100%', padding: '6px 10px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#fff' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#788078', marginBottom: '3px' }}>
                          Description Narrative
                        </label>
                        <textarea
                          rows={3}
                          value={pillar.description || ''}
                          onChange={e => updateAboutPillar(idx, 'description', e.target.value)}
                          placeholder="Core philosophy description..."
                          style={{ width: '100%', padding: '6px 10px', border: '1px solid #ddd', fontFamily: 'system-ui, sans-serif', fontSize: '12px', lineHeight: 1.4, background: '#fff' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', textTransform: 'uppercase', color: '#788078', marginBottom: '3px' }}>
                          Technical Specification Detail
                        </label>
                        <input
                          type="text"
                          value={pillar.detail || ''}
                          onChange={e => updateAboutPillar(idx, 'detail', e.target.value)}
                          placeholder="e.g. Chemically welded PMMA matrix with zero visible joint lines under 600-grit honing."
                          style={{ width: '100%', padding: '6px 10px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', background: '#fff', color: '#444' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION 4: CHAPTER 03 BANGALORE FOUNDRY & WORKSHOP */}
              <div style={{ background: '#ffffff', padding: '28px', border: '1px solid rgba(0,0,0,0.08)' }}>
                <div style={{ borderBottom: '1px solid #f0efe8', paddingBottom: '14px', marginBottom: '20px' }}>
                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Chapter 03 • Bangalore Foundry & Workshop
                  </div>
                  <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', margin: '4px 0 0 0', fontWeight: 400 }}>
                    Fabrication Atelier Photography & Operations
                  </h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '24px', alignItems: 'start' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Chapter Heading
                      </label>
                      <input
                        type="text"
                        value={safeAbout.chapter3Title || ''}
                        onChange={e => updateAboutField('chapter3Title', e.target.value)}
                        placeholder="How we work: Bangalore Foundry."
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'var(--serif, serif)', fontSize: '16px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Workshop Photo URL
                      </label>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                        <input
                          type="text"
                          value={safeAbout.workshopPhotoUrl || ''}
                          onChange={e => updateAboutField('workshopPhotoUrl', e.target.value)}
                          placeholder="/images/images/app_residential_calacatta_greige_1.jpg"
                          style={{ flex: 1, padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                        />
                        <select
                          value=""
                          onChange={e => { if (e.target.value) updateAboutField('workshopPhotoUrl', e.target.value); }}
                          style={{ padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', background: '#f8f7f2' }}
                        >
                          <option value="">Media Asset...</option>
                          {mediaAssets.map(img => (
                            <option key={`about-ws-${img}`} value={img}>{img.split('/').pop()}</option>
                          ))}
                        </select>
                      </div>

                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: '#f0efe8', border: '1px solid #ddd', cursor: 'pointer', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}>
                        <span>📁</span>
                        <span>Upload New Workshop Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const url = await uploadImageFile(file);
                              if (url) {
                                updateAboutField('workshopPhotoUrl', url);
                                showToast('✓ Workshop photo uploaded and updated!', 'success');
                              }
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', textTransform: 'uppercase', color: '#788078', marginBottom: '4px' }}>
                        Workshop Photo Technical Caption
                      </label>
                      <input
                        type="text"
                        value={safeAbout.workshopPhotoCaption || ''}
                        onChange={e => updateAboutField('workshopPhotoCaption', e.target.value)}
                        placeholder="5-Axis CNC Thermoforming and Continuous 12mm Seamless Inconspicuous Joinery"
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', fontFamily: 'Urbanist, sans-serif', fontSize: '12px' }}
                      />
                    </div>
                  </div>

                  <div style={{ background: '#faf9f6', padding: '16px', border: '1px solid #e5e4de' }}>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', marginBottom: '10px' }}>
                      Workshop Photo Live Preview
                    </div>
                    <div style={{ position: 'relative', width: '100%', height: '220px', background: '#1a1d19', overflow: 'hidden', border: '1px solid #ddd' }}>
                      {safeAbout.workshopPhotoUrl ? (
                        <img
                          src={safeAbout.workshopPhotoUrl}
                          alt="Workshop"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={e => { (e.target as HTMLElement).style.display = 'none'; }}
                        />
                      ) : (
                        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                          No image selected
                        </div>
                      )}
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '10px', background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 100%)', color: '#fff' }}>
                        <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#ccc' }}>
                          {safeAbout.workshopPhotoCaption || 'Workshop Fabrication'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* BOTTOM SAVE BAR */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '16px 24px', background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)' }}>
                <button
                  onClick={handleSaveAbout}
                  disabled={isContextLoading}
                  style={{
                    padding: '10px 24px',
                    background: '#1a1d19',
                    color: '#ffffff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: isContextLoading ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>💾</span>
                  <span>{isContextLoading ? 'Saving...' : 'Save All Studio Story Changes & Push Live ✓'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 9: MEDIA ASSET LIBRARY & DIRECT UPLOADER
        ========================================================================= */}
        {activeTab === 'media' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Visual Storage & Asset Repository
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Media Asset Library ({mediaAssets.length} items)
                </h2>
              </div>

              {/* Upload Input */}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  style={{ display: 'none' }}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  style={{
                    padding: '8px 18px',
                    background: '#1a1d19',
                    color: '#fff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    letterSpacing: '0.06em',
                    cursor: uploading ? 'wait' : 'pointer',
                  }}
                >
                  {uploading ? 'Uploading...' : '↑ Upload New Image'}
                </button>
              </div>
            </div>

            {/* Filter buttons */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              {[
                { label: 'All Assets', val: 'all' },
                { label: 'Applications', val: 'applications' },
                { label: 'Materials & Slabs', val: 'materials' },
                { label: 'Uploads', val: 'uploads' },
              ].map(f => (
                <button
                  key={f.val}
                  onClick={() => setMediaFilter(f.val)}
                  style={{
                    padding: '6px 14px',
                    background: mediaFilter === f.val ? '#1a1d19' : '#ffffff',
                    color: mediaFilter === f.val ? '#ffffff' : '#1a1d19',
                    border: '1px solid rgba(0,0,0,0.08)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '10px',
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Media Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
              {mediaAssets
                .filter(img => {
                  if (mediaFilter === 'all') return true;
                  return img.includes(mediaFilter);
                })
                .map((img, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#ffffff',
                      border: '1px solid rgba(0,0,0,0.08)',
                      padding: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ width: '100%', height: '130px', position: 'relative', background: '#222', overflow: 'hidden' }}>
                      {img.startsWith('data:') ? (
                        <img
                          src={img}
                          alt="media asset"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <Image
                          src={img}
                          alt="media asset"
                          fill
                          sizes="200px"
                          style={{ objectFit: 'cover' }}
                        />
                      )}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{
                        fontFamily: 'Urbanist, sans-serif',
                        fontSize: '9px',
                        padding: '1px 5px',
                        background: img.startsWith('data:') ? 'rgba(33, 150, 243, 0.1)' : 'rgba(76, 175, 80, 0.1)',
                        color: img.startsWith('data:') ? '#1565c0' : '#2e7d32',
                        border: `1px solid ${img.startsWith('data:') ? 'rgba(33, 150, 243, 0.3)' : 'rgba(76, 175, 80, 0.3)'}`,
                      }}>
                        {img.startsWith('data:') ? 'Inline Data URL' : 'Local Storage'}
                      </span>
                    </div>
                    <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#555', wordBreak: 'break-all', minHeight: '28px' }}>
                      {img.startsWith('data:') ? `Embedded Base64 (~${Math.round(img.length / 1024)} KB)` : img.split('/').pop()}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: 'auto' }}>
                      <button
                        onClick={() => copyToClipboard(img)}
                        style={{
                          flex: 1,
                          padding: '6px',
                          background: '#f5f4ee',
                          border: '1px solid rgba(0,0,0,0.08)',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '9px',
                          cursor: 'pointer',
                        }}
                      >
                        Copy Path ⎘
                      </button>
                      <button
                        onClick={() => {
                          if (localHeroSlides[selectedSlideIndex]) {
                            updateSlideField(selectedSlideIndex, 'image', img);
                            setActiveTab('hero');
                            showToast(`Assigned ${img.split('/').pop()} to Hero Slide 0${selectedSlideIndex + 1}`, 'success');
                          }
                        }}
                        title="Assign to Hero Slide"
                        style={{
                          padding: '6px 8px',
                          background: '#1a1d19',
                          color: '#fff',
                          border: 'none',
                          fontFamily: 'Urbanist, sans-serif',
                          fontSize: '9px',
                          cursor: 'pointer',
                        }}
                      >
                        Hero
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 8: SAMPLE SPECIMEN ORDERS & CART TRACKING
        ========================================================================= */}
        {activeTab === 'orders' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Specimen Box Pipeline · Real-Time Client Carts
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Sample Orders & Cart Tracking
                </h2>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#6d746d', margin: '6px 0 0 0' }}>
                  Track architects placing specimen sample orders, live draft checkouts as they type, delivery shipping slips, and shortlisted materials.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#e8f5e9',
                    border: '1px solid #a5d6a7',
                    padding: '6px 12px',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '10px',
                    color: '#2e7d32',
                    fontWeight: 600,
                    letterSpacing: '0.05em',
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#2e7d32' }}></span>
                  LIVE REAL-TIME STREAM
                </span>
                <button
                  onClick={() => fetchOrders()}
                  style={{
                    padding: '8px 16px',
                    background: '#ffffff',
                    border: '1px solid rgba(0,0,0,0.15)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  ↻ {isLoadingOrders ? 'Refreshing...' : 'Refresh'}
                </button>
                <button
                  onClick={handleExportOrdersCSV}
                  style={{
                    padding: '8px 16px',
                    background: '#1a1d19',
                    color: '#ffffff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  📥 Export Orders CSV ({orders.length})
                </button>
              </div>
            </div>

            {/* Filter Pills and Search */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { key: 'all', label: `All (${orders.length})` },
                  { key: 'submitted', label: `Submitted (${orders.filter(o => o.status === 'submitted').length})` },
                  { key: 'in-progress', label: `Drafts In-Progress (${orders.filter(o => o.status === 'in-progress').length})` },
                  { key: 'dispatched', label: `Dispatched (${orders.filter(o => o.status === 'dispatched').length})` },
                  { key: 'delivered', label: `Delivered (${orders.filter(o => o.status === 'delivered').length})` },
                ].map(filter => (
                  <button
                    key={filter.key}
                    onClick={() => setOrderFilter(filter.key)}
                    style={{
                      padding: '6px 14px',
                      background: orderFilter === filter.key ? '#1a1d19' : '#ffffff',
                      color: orderFilter === filter.key ? '#ffffff' : '#4d544d',
                      border: '1px solid rgba(0,0,0,0.12)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              <div style={{ width: '320px', maxWidth: '100%' }}>
                <input
                  type="text"
                  placeholder="Search by architect, studio, city, email..."
                  value={orderSearchQuery}
                  onChange={e => setOrderSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 14px',
                    background: '#ffffff',
                    border: '1px solid rgba(0,0,0,0.15)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Order Cards List */}
            {orders
              .filter(order => {
                if (orderFilter !== 'all' && order.status !== orderFilter) return false;
                if (!orderSearchQuery.trim()) return true;
                const q = orderSearchQuery.toLowerCase();
                return (
                  order.orderNumber.toLowerCase().includes(q) ||
                  order.customer.name.toLowerCase().includes(q) ||
                  order.customer.studio.toLowerCase().includes(q) ||
                  order.customer.email.toLowerCase().includes(q) ||
                  order.customer.city.toLowerCase().includes(q) ||
                  order.items.some(it => it.name.toLowerCase().includes(q) || it.colour.toLowerCase().includes(q))
                );
              })
              .length === 0 ? (
              <div style={{ background: '#ffffff', padding: '48px', border: '1px solid rgba(0,0,0,0.08)', textAlign: 'center' }}>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#2e7d32', textTransform: 'uppercase', fontWeight: 600 }}>
                  ● Real-Time Listener Ready · Clean Production Database
                </div>
                <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', fontWeight: 400, margin: '8px 0 12px 0' }}>
                  No Sample Orders Yet
                </h3>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#889088', maxWidth: '460px', margin: '0 auto' }}>
                  Zero mock data active. The moment an architect clicks &quot;+ Request Specimen&quot; and begins typing their details, their shortlisted materials and draft checkout will stream here in real time.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {orders
                  .filter(order => {
                    if (orderFilter !== 'all' && order.status !== orderFilter) return false;
                    if (!orderSearchQuery.trim()) return true;
                    const q = orderSearchQuery.toLowerCase();
                    return (
                      order.orderNumber.toLowerCase().includes(q) ||
                      order.customer.name.toLowerCase().includes(q) ||
                      order.customer.studio.toLowerCase().includes(q) ||
                      order.customer.email.toLowerCase().includes(q) ||
                      order.customer.city.toLowerCase().includes(q) ||
                      order.items.some(it => it.name.toLowerCase().includes(q) || it.colour.toLowerCase().includes(q))
                    );
                  })
                  .map(order => {
                    const statusBadgeColors = {
                      submitted: { bg: '#e8f5e9', text: '#2e7d32', border: '#a5d6a7', label: 'SUBMITTED / READY TO DISPATCH' },
                      'in-progress': { bg: '#fff8e1', text: '#b78103', border: '#ffe082', label: 'IN-PROGRESS DRAFT (ENTERING CART)' },
                      dispatched: { bg: '#e3f2fd', text: '#1565c0', border: '#90caf9', label: 'DISPATCHED / IN COURIER' },
                      delivered: { bg: '#f5f5f5', text: '#424242', border: '#e0e0e0', label: 'DELIVERED' },
                      cancelled: { bg: '#ffebee', text: '#c62828', border: '#ef9a9a', label: 'CANCELLED' },
                    }[order.status] || { bg: '#eee', text: '#333', border: '#ccc', label: order.status.toUpperCase() };

                    return (
                      <div
                        key={order.id}
                        style={{
                          background: '#ffffff',
                          border: order.status === 'in-progress' ? '1px dashed #b78103' : '1px solid rgba(0,0,0,0.1)',
                          padding: '24px',
                          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
                        }}
                      >
                        {/* Order Header Row */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid #f0efe8', paddingBottom: '16px', marginBottom: '20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 600, color: '#1a1d19' }}>
                              #{order.orderNumber}
                            </span>
                            <span
                              style={{
                                background: statusBadgeColors.bg,
                                color: statusBadgeColors.text,
                                border: `1px solid ${statusBadgeColors.border}`,
                                padding: '3px 10px',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '10px',
                                letterSpacing: '0.06em',
                                fontWeight: 600,
                              }}
                            >
                              {statusBadgeColors.label}
                            </span>
                            <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078' }}>
                              {new Date(order.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <button
                              onClick={() => handleCopyCourierLabel(order)}
                              style={{
                                padding: '6px 14px',
                                background: '#f5f4ee',
                                border: '1px solid rgba(0,0,0,0.15)',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '11px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              📋 Copy Courier Label
                            </button>
                            <button
                              onClick={() => handleCopySpecimenList(order)}
                              style={{
                                padding: '6px 14px',
                                background: '#f5f4ee',
                                border: '1px solid rgba(0,0,0,0.15)',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '11px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              📦 Specimen Pick List
                            </button>
                            <button
                              onClick={() => handleDeleteOrder(order.id)}
                              style={{
                                padding: '6px 12px',
                                background: 'transparent',
                                border: '1px solid rgba(215,65,50,0.3)',
                                color: '#b93222',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '11px',
                                cursor: 'pointer',
                              }}
                              title="Delete Order Record"
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        {/* Customer & Shipping Details Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                          <div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', marginBottom: '4px' }}>
                              Architect / Specifier
                            </div>
                            <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '18px', fontWeight: 500, color: '#1a1d19' }}>
                              {order.customer.name}
                            </div>
                            {order.customer.studio && (
                              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#4d544d', marginTop: '2px' }}>
                                🏛 {order.customer.studio}
                              </div>
                            )}
                            <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                              {order.customer.email && (
                                <a href={`mailto:${order.customer.email}`} style={{ color: '#1a1d19', textDecoration: 'none' }}>
                                  ✉ {order.customer.email}
                                </a>
                              )}
                              {order.customer.phone && (
                                <a href={`tel:${order.customer.phone}`} style={{ color: '#1a1d19', textDecoration: 'none', fontWeight: 600 }}>
                                  📞 {order.customer.phone}
                                </a>
                              )}
                              {order.customer.projectType && (
                                <div style={{ color: '#788078', marginTop: '4px' }}>
                                  Typology: <span style={{ background: '#f5f4ee', padding: '2px 6px', color: '#1a1d19' }}>{order.customer.projectType}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', marginBottom: '4px' }}>
                              Studio Courier Delivery Address
                            </div>
                            <div style={{ background: '#faf9f5', border: '1px solid #eeece4', padding: '14px 16px', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', lineHeight: 1.6, color: '#2a3029' }}>
                              {order.customer.address ? (
                                <>
                                  <div>{order.customer.address}</div>
                                  <div style={{ fontWeight: 600, marginTop: '4px' }}>
                                    {order.customer.city} {order.customer.pincode ? `— ${order.customer.pincode}` : ''}
                                  </div>
                                </>
                              ) : (
                                <div style={{ color: '#999', fontStyle: 'italic' }}>Address not provided yet (draft)</div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Shortlisted / Cart Specimens Gallery */}
                        <div style={{ borderTop: '1px solid #f0efe8', paddingTop: '18px', marginBottom: '20px' }}>
                          <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', marginBottom: '12px' }}>
                            Cart Material Specimens ({order.items.length} Selected)
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                            {order.items.map((it, idx) => (
                              <div
                                key={`${it.materialSlug}-${idx}`}
                                style={{
                                  background: '#f9f8f4',
                                  border: '1px solid rgba(0,0,0,0.08)',
                                  padding: '10px 12px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '12px',
                                }}
                              >
                              {(() => {
                                const itemMat = contextMaterials.find(m => m.slug === it.materialSlug || m.name === it.name);
                                const itemImage = (it as any).textureImage || (it as any).image || itemMat?.textureImage || itemMat?.image;
                                const itemColor = (it as any).hexColor || itemMat?.hexColor || itemMat?.textureCss || '#e8e4dc';
                                return (
                                  <div
                                    style={{
                                      width: '38px',
                                      height: '38px',
                                      flexShrink: 0,
                                      border: '1px solid rgba(0,0,0,0.15)',
                                      borderRadius: '2px',
                                      background: itemColor,
                                      overflow: 'hidden',
                                      position: 'relative',
                                    }}
                                  >
                                    {itemImage && (
                                      <img
                                        src={itemImage}
                                        alt={it.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                      />
                                    )}
                                  </div>
                                );
                              })()}
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#1a1d19', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {it.name}
                                  </div>
                                  <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                                    {it.finish} · 100mm²
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Order Management Actions Row */}
                        <div style={{ background: '#f5f4ee', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#596059' }}>
                              Update Status:
                            </span>
                            {(['submitted', 'in-progress', 'dispatched', 'delivered', 'cancelled'] as OrderStatus[]).map(st => (
                              <button
                                key={st}
                                onClick={() => handleUpdateOrderStatus(order.id, st)}
                                style={{
                                  padding: '4px 10px',
                                  background: order.status === st ? '#1a1d19' : '#ffffff',
                                  color: order.status === st ? '#ffffff' : '#333333',
                                  border: '1px solid rgba(0,0,0,0.15)',
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '10px',
                                  textTransform: 'uppercase',
                                  cursor: 'pointer',
                                }}
                              >
                                {st}
                              </button>
                            ))}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {order.customer.phone && (
                              <a
                                href={`https://wa.me/${cleanWhatsAppNumber(order.customer.phone)}?text=${encodeURIComponent(
                                  `Hello ${order.customer.name}, this is Ace Spaces Architectural Studio regarding your Specimen Sample Order #${order.orderNumber} (Status: ${order.status.toUpperCase()}).`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  padding: '5px 12px',
                                  background: '#25D366',
                                  color: '#ffffff',
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '10px',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  borderRadius: '2px',
                                }}
                              >
                                💬 WhatsApp Client
                              </a>
                            )}
                            {order.notes && (
                              <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078' }}>
                                Note: {order.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 9: CLIENT CONSULTATION ENQUIRIES & LEADS
        ========================================================================= */}
        {activeTab === 'inquiries' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Client Briefs & Architectural Consultation Requests
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Project Enquiries & Leads
                </h2>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#6d746d', margin: '6px 0 0 0' }}>
                  Submissions from the Contact Consultation Form (`/contact`) covering bespoke joinery, large-scale slabs, and technical material inquiries.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#e8f5e9',
                    border: '1px solid #a5d6a7',
                    padding: '6px 12px',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '10px',
                    color: '#2e7d32',
                    fontWeight: 600,
                    letterSpacing: '0.05em',
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#2e7d32' }}></span>
                  LIVE REAL-TIME STREAM
                </span>
                <button
                  onClick={() => fetchInquiries()}
                  style={{
                    padding: '8px 16px',
                    background: '#ffffff',
                    border: '1px solid rgba(0,0,0,0.15)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  ↻ {isLoadingInquiries ? 'Refreshing...' : 'Refresh Enquiries'}
                </button>
                <button
                  onClick={handleExportInquiriesCSV}
                  style={{
                    padding: '8px 16px',
                    background: '#1a1d19',
                    color: '#ffffff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  📥 Export Inquiries CSV ({inquiries.length})
                </button>
              </div>
            </div>

            {/* Filter Pills and Search */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { key: 'all', label: `All (${inquiries.length})` },
                  { key: 'new', label: `New / Unhandled (${inquiries.filter(i => i.status === 'new').length})` },
                  { key: 'in-discussion', label: `In Discussion (${inquiries.filter(i => i.status === 'in-discussion').length})` },
                  { key: 'sample-sent', label: `Sample Sent (${inquiries.filter(i => i.status === 'sample-sent').length})` },
                  { key: 'closed', label: `Closed (${inquiries.filter(i => i.status === 'closed').length})` },
                ].map(filter => (
                  <button
                    key={filter.key}
                    onClick={() => setInquiryFilter(filter.key)}
                    style={{
                      padding: '6px 14px',
                      background: inquiryFilter === filter.key ? '#1a1d19' : '#ffffff',
                      color: inquiryFilter === filter.key ? '#ffffff' : '#4d544d',
                      border: '1px solid rgba(0,0,0,0.12)',
                      fontFamily: 'Urbanist, sans-serif',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              <div style={{ width: '320px', maxWidth: '100%' }}>
                <input
                  type="text"
                  placeholder="Search by client name, email, project, brief..."
                  value={inquirySearchQuery}
                  onChange={e => setInquirySearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 14px',
                    background: '#ffffff',
                    border: '1px solid rgba(0,0,0,0.15)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Inquiries Cards List */}
            {inquiries
              .filter(inq => {
                if (inquiryFilter !== 'all' && inq.status !== inquiryFilter) return false;
                if (!inquirySearchQuery.trim()) return true;
                const q = inquirySearchQuery.toLowerCase();
                return (
                  inq.inquiryNumber.toLowerCase().includes(q) ||
                  inq.name.toLowerCase().includes(q) ||
                  inq.email.toLowerCase().includes(q) ||
                  (inq.phone && inq.phone.toLowerCase().includes(q)) ||
                  inq.projectType.toLowerCase().includes(q) ||
                  inq.message.toLowerCase().includes(q)
                );
              })
              .length === 0 ? (
              <div style={{ background: '#ffffff', padding: '48px', border: '1px solid rgba(0,0,0,0.08)', textAlign: 'center' }}>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#2e7d32', textTransform: 'uppercase', fontWeight: 600 }}>
                  ● Real-Time Listener Ready · Clean Production Database
                </div>
                <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', fontWeight: 400, margin: '8px 0 12px 0' }}>
                  {inquiries.length === 0 ? 'No Project Enquiries Yet' : `No enquiries matching filter "${inquiryFilter}"`}
                </h3>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#889088', maxWidth: '480px', margin: '0 auto' }}>
                  Zero mock data active. The moment an architect or client submits the Contact Consultation Form (/contact), their specifications, contact info, and space brief will stream here immediately in real time.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {inquiries
                  .filter(inq => {
                    if (inquiryFilter !== 'all' && inq.status !== inquiryFilter) return false;
                    if (!inquirySearchQuery.trim()) return true;
                    const q = inquirySearchQuery.toLowerCase();
                    return (
                      inq.inquiryNumber.toLowerCase().includes(q) ||
                      inq.name.toLowerCase().includes(q) ||
                      inq.email.toLowerCase().includes(q) ||
                      (inq.phone && inq.phone.toLowerCase().includes(q)) ||
                      inq.projectType.toLowerCase().includes(q) ||
                      inq.message.toLowerCase().includes(q)
                    );
                  })
                  .map(inq => {
                    const statusColor = {
                      new: { bg: '#e8f5e9', text: '#2e7d32', border: '#a5d6a7', label: 'NEW ENQUIRY' },
                      'in-discussion': { bg: '#e3f2fd', text: '#1565c0', border: '#90caf9', label: 'IN DISCUSSION' },
                      'sample-sent': { bg: '#f3e5f5', text: '#7b1fa2', border: '#ce93d8', label: 'SPECIMEN SENT' },
                      closed: { bg: '#f5f5f5', text: '#616161', border: '#e0e0e0', label: 'RESOLVED / CLOSED' },
                    }[inq.status] || { bg: '#eee', text: '#333', border: '#ccc', label: inq.status.toUpperCase() };

                    return (
                      <div
                        key={inq.id}
                        style={{
                          background: '#ffffff',
                          border: inq.status === 'new' ? '1px solid #2e7d32' : '1px solid rgba(0,0,0,0.08)',
                          padding: '24px',
                          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
                        }}
                      >
                        {/* Header Row */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid #f0efe8', paddingBottom: '14px', marginBottom: '18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '13px', fontWeight: 600, color: '#1a1d19' }}>
                              #{inq.inquiryNumber}
                            </span>
                            <span
                              style={{
                                background: statusColor.bg,
                                color: statusColor.text,
                                border: `1px solid ${statusColor.border}`,
                                padding: '3px 10px',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '10px',
                                fontWeight: 600,
                              }}
                            >
                              {statusColor.label}
                            </span>
                            <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078' }}>
                              {new Date(inq.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '10px' }}>
                            <a
                              href={`mailto:${inq.email}?subject=Re: Ace Spaces Architectural Consultation [${inq.inquiryNumber}]`}
                              style={{
                                padding: '6px 14px',
                                background: '#1a1d19',
                                color: '#ffffff',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '11px',
                                textDecoration: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              ✉ Reply to {inq.name.split(' ')[0]}
                            </a>
                            {inq.phone && (
                              <a
                                href={`https://wa.me/${cleanWhatsAppNumber(inq.phone)}?text=${encodeURIComponent(
                                  `Hello ${inq.name.split(' ')[0]}, this is Ace Spaces Architectural Studio regarding your project consultation brief [Ref: #${inq.inquiryNumber}].`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  padding: '6px 14px',
                                  background: '#25D366',
                                  color: '#ffffff',
                                  fontFamily: 'Urbanist, sans-serif',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  borderRadius: '2px',
                                }}
                              >
                                💬 WhatsApp {inq.name.split(' ')[0]}
                              </a>
                            )}
                            <button
                              onClick={() => handleDeleteInquiry(inq.id)}
                              style={{
                                padding: '6px 12px',
                                background: 'transparent',
                                border: '1px solid rgba(215,65,50,0.3)',
                                color: '#b93222',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '11px',
                                cursor: 'pointer',
                              }}
                              title="Delete Enquiry"
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        {/* Client details & Project typology */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                          <div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase' }}>
                              Prospective Client
                            </div>
                            <div style={{ fontFamily: 'var(--serif, serif)', fontSize: '17px', fontWeight: 500, color: '#1a1d19' }}>
                              {inq.name}
                            </div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#4d544d', marginTop: '4px' }}>
                              <a href={`mailto:${inq.email}`} style={{ color: '#1a1d19', textDecoration: 'none' }}>
                                ✉ {inq.email}
                              </a>
                              {inq.phone && (
                                <span style={{ marginLeft: '12px' }}>
                                  <a href={`tel:${inq.phone}`} style={{ color: '#1a1d19', textDecoration: 'none', fontWeight: 600 }}>
                                    📞 {inq.phone}
                                  </a>
                                </span>
                              )}
                            </div>
                          </div>

                          <div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase' }}>
                              Project Typology & Scope
                            </div>
                            <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#1a1d19', fontWeight: 500, marginTop: '2px' }}>
                              {inq.projectType}
                            </div>
                          </div>
                        </div>

                        {/* Brief Message Callout */}
                        <div style={{ background: '#faf9f5', border: '1px solid #eeece4', padding: '16px', marginBottom: '16px' }}>
                          <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase', marginBottom: '6px' }}>
                            Consultation Brief & Space Requirements
                          </div>
                          <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', lineHeight: 1.65, color: '#2a3029', whiteSpace: 'pre-wrap' }}>
                            {inq.message}
                          </div>
                        </div>

                        {/* Status update buttons */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '10px', color: '#788078', textTransform: 'uppercase' }}>
                            Update Stage:
                          </span>
                          {(['new', 'in-discussion', 'sample-sent', 'closed'] as InquiryStatus[]).map(st => (
                            <button
                              key={st}
                              onClick={() => handleUpdateInquiryStatus(inq.id, st)}
                              style={{
                                padding: '4px 10px',
                                background: inq.status === st ? '#1a1d19' : '#ffffff',
                                color: inq.status === st ? '#ffffff' : '#4d544d',
                                border: '1px solid rgba(0,0,0,0.15)',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '10px',
                                textTransform: 'uppercase',
                                cursor: 'pointer',
                              }}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 10: DISPATCH NEWSLETTER SUBSCRIBERS
        ========================================================================= */}
        {activeTab === 'dispatch' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#788078', textTransform: 'uppercase' }}>
                  Audience & Editorial Monograph Distribution
                </div>
                <h2 style={{ fontFamily: 'var(--serif, serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0 0' }}>
                  Dispatch Newsletter Subscribers ({subscribers.length})
                </h2>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#6d746d', margin: '6px 0 0 0' }}>
                  Verified email addresses gathered from the footer &quot;Join the Dispatch&quot; subscription form across the site.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#e8f5e9',
                    border: '1px solid #a5d6a7',
                    padding: '6px 12px',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '10px',
                    color: '#2e7d32',
                    fontWeight: 600,
                    letterSpacing: '0.05em',
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#2e7d32' }}></span>
                  LIVE REAL-TIME STREAM
                </span>
                <button
                  onClick={handleCopyAllSubscriberEmails}
                  style={{
                    padding: '8px 16px',
                    background: '#1a1d19',
                    color: '#ffffff',
                    border: 'none',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  📋 Copy All Emails ({subscribers.length})
                </button>
                <button
                  onClick={handleExportSubscribersCSV}
                  style={{
                    padding: '8px 16px',
                    background: '#ffffff',
                    border: '1px solid rgba(0,0,0,0.15)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  📥 Export CSV
                </button>
                <button
                  onClick={() => fetchSubscribers()}
                  style={{
                    padding: '8px 16px',
                    background: '#ffffff',
                    border: '1px solid rgba(0,0,0,0.15)',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  ↻ Refresh
                </button>
              </div>
            </div>

            {/* Search */}
            <div style={{ marginBottom: '20px' }}>
              <input
                type="text"
                placeholder="Search subscriber emails..."
                value={subscriberSearchQuery}
                onChange={e => setSubscriberSearchQuery(e.target.value)}
                style={{
                  width: '360px',
                  maxWidth: '100%',
                  padding: '8px 14px',
                  background: '#ffffff',
                  border: '1px solid rgba(0,0,0,0.15)',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '11px',
                  outline: 'none',
                }}
              />
            </div>

            {/* Subscribers Table or Clean Empty State */}
            {subscribers.length === 0 ? (
              <div style={{ background: '#ffffff', padding: '48px', border: '1px solid rgba(0,0,0,0.08)', textAlign: 'center' }}>
                <div style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '11px', color: '#2e7d32', textTransform: 'uppercase', fontWeight: 600 }}>
                  ● Real-Time Listener Ready · Clean Production Database
                </div>
                <h3 style={{ fontFamily: 'var(--serif, serif)', fontSize: '20px', fontWeight: 400, margin: '8px 0 12px 0' }}>
                  No Newsletter Subscribers Yet
                </h3>
                <p style={{ fontFamily: 'Urbanist, sans-serif', fontSize: '12px', color: '#889088', maxWidth: '480px', margin: '0 auto' }}>
                  Zero mock data active. The moment an architect or visitor signs up via the &quot;Join the Dispatch&quot; form in the footer, their verified email will instantly appear in this table in real time.
                </p>
              </div>
            ) : (
              <div style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontFamily: 'Urbanist, sans-serif', fontSize: '11px' }}>
                  <thead>
                    <tr style={{ background: '#f5f4ee', borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
                      <th style={{ padding: '12px 16px', color: '#788078', fontWeight: 500, width: '40px' }}>#</th>
                      <th style={{ padding: '12px 16px', color: '#788078', fontWeight: 500 }}>Email Address</th>
                      <th style={{ padding: '12px 16px', color: '#788078', fontWeight: 500 }}>Source</th>
                      <th style={{ padding: '12px 16px', color: '#788078', fontWeight: 500 }}>Subscribed On</th>
                      <th style={{ padding: '12px 16px', color: '#788078', fontWeight: 500 }}>Status</th>
                      <th style={{ padding: '12px 16px', color: '#788078', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscribers
                      .filter(sub => !subscriberSearchQuery.trim() || sub.email.toLowerCase().includes(subscriberSearchQuery.toLowerCase()))
                      .map((sub, index) => (
                        <tr key={sub.id} style={{ borderBottom: '1px solid #f0efe8' }}>
                          <td style={{ padding: '12px 16px', color: '#888' }}>{index + 1}</td>
                          <td style={{ padding: '12px 16px', fontWeight: 600, color: '#1a1d19' }}>
                            <a href={`mailto:${sub.email}`} style={{ color: '#1a1d19', textDecoration: 'none' }}>
                              {sub.email}
                            </a>
                          </td>
                          <td style={{ padding: '12px 16px', color: '#666' }}>{sub.source}</td>
                          <td style={{ padding: '12px 16px', color: '#666' }}>
                            {new Date(sub.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{ background: '#e8f5e9', color: '#2e7d32', border: '1px solid #a5d6a7', padding: '2px 8px', fontSize: '9px', fontWeight: 600 }}>
                              {sub.status.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(sub.email);
                                showToast(`✓ Copied ${sub.email}`, 'success');
                              }}
                              style={{
                                background: 'transparent',
                                border: '1px solid #ddd',
                                padding: '4px 8px',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '10px',
                                cursor: 'pointer',
                                marginRight: '8px',
                              }}
                            >
                              📋 Copy
                            </button>
                            <a
                              href={`mailto:${sub.email}?subject=Ace%20Spaces%20—%20Specifier%20Dispatch%20Monograph`}
                              style={{
                                textDecoration: 'none',
                                color: '#1a1d19',
                                border: '1px solid #ddd',
                                padding: '4px 8px',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '10px',
                                marginRight: '10px',
                              }}
                            >
                              ✉ Email
                            </a>
                            <button
                              onClick={() => handleDeleteSubscriber(sub.id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#b93222',
                                cursor: 'pointer',
                                fontFamily: 'Urbanist, sans-serif',
                                fontSize: '11px',
                              }}
                            >
                              Remove
                            </button>
                          </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        )}
        </main>
      </div>

      {/* Admin Footer Bar */}
      <footer style={{
        background: '#1a1d19',
        color: '#8c968c',
        padding: '16px 28px',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontFamily: 'Urbanist, sans-serif',
        fontSize: '10px',
      }}>
        <span>ACE SPACES STUDIO CONSOLE · RAW ARCHITECTURAL FOUNDRY</span>
        <span>Bengaluru Studio: 12.9716° N, 77.5946° E</span>
        <span>Version 2.4.0 (Synchronized)</span>
      </footer>
    </div>
  );
}
