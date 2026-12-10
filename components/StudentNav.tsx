'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SignOutButton from '@/components/SignOutButton';

/**
 * Navegação inferior do aluno (mobile-first, como na referência):
 * o polegar alcança tudo; o topo fica só com a marca.
 */
const ITEMS = [
  { href: '/aluno', label: 'Trilha', emoji: '🗺️' },
  { href: '/aluno/competencias', label: 'Competências', emoji: '🧭' },
  { href: '/aluno/pratica', label: 'Prática livre', emoji: '🎵' },
] as const;

export default function StudentNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-3xl items-stretch justify-around px-2 py-2">
        {ITEMS.map((item) => {
          const active =
            pathname === item.href || (item.href !== '/aluno' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-xs font-bold ${
                active ? 'bg-plum/20 text-plum-light' : 'text-muted hover:bg-white/5 hover:text-ink'
              }`}
            >
              <span className="text-xl leading-none">{item.emoji}</span>
              {item.label}
            </Link>
          );
        })}
        <div className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 text-xs font-bold text-muted">
          <span className="text-xl leading-none">🚪</span>
          <SignOutButton />
        </div>
      </div>
    </nav>
  );
}
