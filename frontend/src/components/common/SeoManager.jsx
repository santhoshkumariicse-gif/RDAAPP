import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const BASE_URL = import.meta.env.VITE_SITE_URL || window.location.origin;
const DEFAULT_TITLE = 'RDA LorryBook | Driver Booking Platform';
const DEFAULT_DESCRIPTION =
  'RDA LorryBook helps lorry owners book verified drivers, manage logistics bookings, and monitor live trip operations.';

const ROUTE_SEO = {
  '/': {
    title: 'RDA LorryBook | Book Verified Lorry Drivers',
    description:
      'Find and book verified lorry drivers, manage fleet bookings, and track your transport operations with RDA LorryBook.',
    robots: 'index,follow',
  },
  '/drivers': {
    title: 'Search Drivers | RDA LorryBook',
    description:
      'Browse and compare verified lorry drivers by location, experience, and license type on RDA LorryBook.',
    robots: 'index,follow',
  },
  '/book': {
    title: 'Book Driver | RDA LorryBook',
    description:
      'Create a mobile-friendly booking request for a verified lorry driver on RDA LorryBook.',
    robots: 'noindex,nofollow',
  },
  '/login': {
    title: 'Login | RDA LorryBook',
    description: 'Sign in to manage your lorry booking account and transport operations securely.',
    robots: 'noindex,nofollow',
  },
  '/register': {
    title: 'Create Account | RDA LorryBook',
    description: 'Create a driver or owner account to start booking lorry transport services on RDA LorryBook.',
    robots: 'noindex,nofollow',
  },
  '/forgot-password': {
    title: 'Forgot Password | RDA LorryBook',
    description: 'Request a secure password reset link for your RDA LorryBook account.',
    robots: 'noindex,nofollow',
  },
  '/terms': {
    title: 'Terms and Conditions | RDA LorryBook',
    description: 'Read the Terms and Conditions for using the RDA LorryBook lorry driver booking platform.',
    robots: 'index,follow',
  },
  '/privacy': {
    title: 'Privacy Policy | RDA LorryBook',
    description: 'Read how RDA LorryBook collects, processes, and protects personal data under its Privacy Policy.',
    robots: 'index,follow',
  },
  '/driver/dashboard': {
    title: 'Driver Dashboard | RDA LorryBook',
    description: 'Manage bookings, profile, wallet, and live tracking in your driver dashboard.',
    robots: 'noindex,nofollow',
  },
  '/owner/dashboard': {
    title: 'Owner Dashboard | RDA LorryBook',
    description: 'Manage bookings, lorries, analytics, and live tracking in your owner dashboard.',
    robots: 'noindex,nofollow',
  },
  '/wallet': {
    title: 'Wallet | RDA LorryBook',
    description: 'Manage your wallet balance and transactions for bookings and payments.',
    robots: 'noindex,nofollow',
  },
  '/admin': {
    title: 'Admin Panel | RDA LorryBook',
    description: 'Admin control panel for platform operations and analytics.',
    robots: 'noindex,nofollow',
  },
};

const upsertMeta = (selector, attrName, attrValue, content) => {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attrName, attrValue);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
};

const upsertCanonical = (href) => {
  let link = document.head.querySelector("link[rel='canonical']");
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

const resolveSeo = (pathname) => {
  if (ROUTE_SEO[pathname]) return ROUTE_SEO[pathname];
  if (pathname.startsWith('/drivers/')) {
    return {
      title: 'Driver Profile | RDA LorryBook',
      description: 'View driver profile details, experience, and booking information on RDA LorryBook.',
      robots: 'index,follow',
    };
  }
  if (pathname.startsWith('/book/')) {
    return {
      title: 'Book Driver | RDA LorryBook',
      description: 'Create and submit a booking request for a verified lorry driver.',
      robots: 'noindex,nofollow',
    };
  }
  if (pathname.startsWith('/bookings/')) {
    return {
      title: 'Booking Details | RDA LorryBook',
      description: 'Review booking details and trip status in your RDA LorryBook account.',
      robots: 'noindex,nofollow',
    };
  }
  if (pathname.startsWith('/reset-password/')) {
    return {
      title: 'Reset Password | RDA LorryBook',
      description: 'Set a new password for your RDA LorryBook account.',
      robots: 'noindex,nofollow',
    };
  }
  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    robots: 'index,follow',
  };
};

export default function SeoManager() {
  const location = useLocation();

  useEffect(() => {
    const { pathname } = location;
    const seo = resolveSeo(pathname);
    const canonicalUrl = `${BASE_URL}${pathname}`;

    document.title = seo.title;

    upsertMeta("meta[name='description']", 'name', 'description', seo.description);
    upsertMeta("meta[name='robots']", 'name', 'robots', seo.robots);
    upsertMeta("meta[property='og:title']", 'property', 'og:title', seo.title);
    upsertMeta("meta[property='og:description']", 'property', 'og:description', seo.description);
    upsertMeta("meta[property='og:url']", 'property', 'og:url', canonicalUrl);
    upsertMeta("meta[name='twitter:title']", 'name', 'twitter:title', seo.title);
    upsertMeta("meta[name='twitter:description']", 'name', 'twitter:description', seo.description);

    upsertCanonical(canonicalUrl);
  }, [location]);

  return null;
}
