import { Link, useRouterState } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { MapPin, Building2, Sun, Moon, Plus, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Header() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const isLandActive = pathname === '/' || pathname.startsWith('/land');
  const isHomesActive = pathname.startsWith('/homes');

  return (
    <header className="w-full border-b border-border bg-background/95 backdrop-blur-md">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex h-16 items-center justify-between gap-4">
        {/* Brand + Top-Level Category Switcher (Land | Homes) */}
        <div className="flex items-center gap-6">
          <Link to="/land" className="flex items-center gap-2 shrink-0">
            <span className="inline-block font-extrabold text-xl tracking-tight text-primary">
              Khajiit
            </span>
            <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent/10 text-accent">
              Real Estate
            </span>
          </Link>

          <nav aria-label="Property Categories" className="flex items-center gap-1 bg-muted/70 p-1 rounded-full border border-border/60">
            <Link
              to="/land"
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                isLandActive
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <MapPin size={15} className={isLandActive ? 'text-accent' : ''} />
              <span>Land</span>
            </Link>
            <Link
              to="/homes/buy"
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                isHomesActive
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Building2 size={15} className={isHomesActive ? 'text-accent' : ''} />
              <span>Homes</span>
            </Link>
          </nav>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleDarkMode}
            title="Toggle Dark Mode"
            className="rounded-full"
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="rounded-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold shadow-sm gap-1.5 px-4">
                <Plus size={16} />
                <span className="hidden sm:inline">Post Property</span>
                <span className="sm:hidden">Post</span>
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-2xl p-1.5">
              <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5">
                <Link to="/sell/land" className="flex items-center gap-2 font-medium">
                  <MapPin size={16} className="text-accent" />
                  Post Land / Plot
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="cursor-pointer rounded-xl py-2.5">
                <Link to="/sell/home" className="flex items-center gap-2 font-medium">
                  <Building2 size={16} className="text-accent" />
                  Post House / Apartment
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link to="/profile" className="ml-1" title="My Account & Listings">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity">
              A
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
