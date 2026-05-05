'use client';

import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) return null;

  const isActive = (path) => pathname === path ? 'active' : '';

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link href="/match" className="navbar-brand">
          <span>⚡ Student Connect</span>
        </Link>

        <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
          <span></span><span></span><span></span>
        </button>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <Link href="/match" className={isActive('/match')} onClick={() => setMenuOpen(false)}>🎯 Match</Link>
          <Link href="/hackathons" className={isActive('/hackathons')} onClick={() => setMenuOpen(false)}>🏆 Hackathons</Link>
          <Link href="/profile" className={isActive('/profile')} onClick={() => setMenuOpen(false)}>👤 Profile</Link>
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button onClick={() => { logout(); setMenuOpen(false); }} className="btn btn-ghost btn-sm">Logout</button>
        </div>
      </div>
    </nav>
  );
}
