'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

interface Branding {
  name: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
}

const defaults: Branding = {
  name: 'Estate Manager',
  logoUrl: null,
  primaryColor: '#2563eb',
  secondaryColor: '#64748b',
};

const BrandingContext = createContext<Branding>(defaults);

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const [branding, setBranding] = useState<Branding>(defaults);

  useEffect(() => {
    const hostname = window.location.hostname;
    const baseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN || '';

    let estateSubdomain: string | null = null;
    if (baseDomain && hostname.endsWith(`.${baseDomain}`)) {
      const candidate = hostname.slice(0, -(baseDomain.length + 1));
      if (candidate && !candidate.includes('.') && !['www', 'app'].includes(candidate)) {
        estateSubdomain = candidate;
      }
    }

    if (estateSubdomain) {
      api.get(`/estates/branding/${estateSubdomain}`)
        .then((res) => setBranding(res.data))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty('--color-primary', branding.primaryColor);
    document.documentElement.style.setProperty('--color-secondary', branding.secondaryColor);
  }, [branding]);

  return <BrandingContext.Provider value={branding}>{children}</BrandingContext.Provider>;
}

export const useBranding = () => useContext(BrandingContext);
