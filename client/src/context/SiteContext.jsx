import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [data, setData] = useState({
    settings: {
      agency_name: 'MASTER LEARNING AGENCY',
      agency_subtitle: 'Formation & Accompagnement Professionnel',
      logo_url: '/images/logo.png',
      currency: 'DZD',
      show_prices: true,
    },
    content: {},
    categories: [],
    featuredServices: [],
    testimonials: [],
    faqs: [],
  });
  const [loading, setLoading] = useState(true);

  const refreshSite = useCallback(async () => {
    try {
      const res = await api.get('/api/public/bootstrap');
      setData(res);
      if (res?.settings?.agency_name) {
        document.title = `${res.settings.agency_name} — ${res.settings.agency_subtitle || 'Formation & Accompagnement'}`;
      }
    } catch {
      // keep fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  return (
    <SiteContext.Provider value={{ ...data, loading, refreshSite }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
