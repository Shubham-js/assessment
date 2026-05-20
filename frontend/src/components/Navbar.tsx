'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const isHR = user?.role === 'HR';
  const displayName = user?.displayName ?? user?.email?.split('@')[0] ?? '';

  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const hrLinks = [
    { href: '/hr',              label: 'Jobs' },
    { href: '/hr/applications', label: 'Applications' },
    { href: '/hr/search',       label: 'Candidate Search' },
  ];

  const candidateLinks = [
    { href: '/candidate',              label: 'Jobs' },
    { href: '/candidate/applications', label: 'My Applications' },
    { href: '/candidate/profile',      label: 'Profile' },
  ];

  const links = isHR ? hrLinks : candidateLinks;

  return (
    <nav className="relative bg-blue-700 text-white px-6 py-3 flex items-center justify-between shadow-md">
      <Link
        href={isHR ? '/hr' : '/candidate'}
        className="text-lg font-bold tracking-tight hover:text-blue-100"
      >
        HireIT
      </Link>

      {/* Centred tagline */}
      <p className="absolute left-1/2 -translate-x-1/2 text-xs font-medium tracking-widest text-blue-200 uppercase select-none hidden sm:block">
        Talent meets opportunity
      </p>

      {/* ⋯ menu */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Open menu"
          className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          {/* Vertical three-dot ellipsis */}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
            <path fillRule="evenodd" d="M10.5 6a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Zm0 6a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Zm0 6a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Z" clipRule="evenodd" />
          </svg>
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 text-gray-700">
            {/* User identity */}
            <div className="px-4 py-2.5 border-b border-gray-100">
              <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Signed in as</p>
              <p className="text-sm font-semibold text-gray-800 truncate mt-0.5">{displayName}</p>
            </div>

            {/* Nav links */}
            <div className="py-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center px-4 py-2 text-sm hover:bg-gray-50 transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Logout */}
            <div className="border-t border-gray-100 py-1">
              <button
                onClick={() => { setOpen(false); logout(); }}
                className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
                </svg>
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
