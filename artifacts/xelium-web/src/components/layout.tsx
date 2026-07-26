import React from 'react';
import { useAuth } from '../contexts/auth';
import { Link, useLocation } from 'wouter';
import { BookOpen, Feather, Library, User, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { logout } = useAuth();
  const [location] = useLocation();

  const navItems = [
    { href: '/theory', label: 'Theory', icon: BookOpen, primaryColor: 'text-primary' },
    { href: '/stories', label: 'Stories', icon: Feather, primaryColor: 'text-secondary' },
    { href: '/vault', label: 'Vault', icon: Library },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background selection:bg-primary/20">
      {/* Sidebar Desktop / Topbar Mobile */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border/60 bg-card/50 flex flex-col items-center py-6 px-4 shrink-0 shadow-sm relative z-10">
        <div className="mb-10 text-center w-full">
          <Link href="/theory" className="inline-block hover:opacity-80 transition-opacity">
            <h1 className="font-cursive text-5xl text-foreground tracking-wide">Xelium</h1>
            <p className="text-muted-foreground text-xs uppercase tracking-[0.2em] mt-2 font-sans font-semibold">Genius Training</p>
          </Link>
        </div>

        <nav className="flex flex-row md:flex-col gap-2 w-full flex-1 justify-center md:justify-start">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-300 font-serif text-lg",
                  isActive 
                    ? "bg-muted shadow-inner text-foreground font-semibold" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                <item.icon size={20} className={cn(isActive && item.primaryColor, "shrink-0")} strokeWidth={isActive ? 2.5 : 1.5} />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-8 w-full hidden md:block border-t border-border/60">
          <button 
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors font-serif text-lg"
          >
            <LogOut size={20} strokeWidth={1.5} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-y-auto bg-background/50">
        <div className="max-w-4xl mx-auto w-full px-4 py-8 md:px-8 md:py-12 relative">
          {/* Subtle paper texture overlay */}
          <div className="fixed inset-0 pointer-events-none opacity-[0.02] mix-blend-multiply" 
               style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/paper.png")' }}></div>
          {children}
        </div>
      </main>
    </div>
  );
}
