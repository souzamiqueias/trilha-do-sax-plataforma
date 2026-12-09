import type { ReactNode } from 'react';
import Link from 'next/link';

export function ProgressBar({ value, max, className = '' }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={`h-3 w-full overflow-hidden rounded-full bg-stone-200 ${className}`}>
      <div className="h-full rounded-full bg-leaf transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function LevelBadge({ level }: { level: 'bronze' | 'prata' | 'ouro' | null }) {
  if (!level) return <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-bold text-stone-600">Não iniciada</span>;
  const styles = {
    bronze: 'bg-amber-100 text-amber-800 border-amber-300',
    prata: 'bg-slate-200 text-slate-800 border-slate-300',
    ouro: 'bg-yellow-100 text-yellow-800 border-yellow-400',
  } as const;
  const labels = { bronze: '🥉 Bronze', prata: '🥈 Prata', ouro: '🥇 Ouro' } as const;
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${styles[level]}`}>{labels[level]}</span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-stone-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-lg font-extrabold text-stone-800">{children}</h2>;
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">{children}</div>
  );
}

export function PrimaryButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className="rounded-xl bg-leaf px-5 py-3 font-extrabold text-white shadow-sm transition hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-50"
      {...props}
    >
      {children}
    </button>
  );
}

export function SetupNotice() {
  return (
    <Notice>
      <p className="font-bold">O Supabase ainda não está configurado.</p>
      <p className="mt-1">
        Este aplicativo precisa de um projeto Supabase (gratuito) para login, progresso e gravações.
        Siga o passo a passo do <code className="font-mono">README.md</code> — criar o projeto, rodar a
        migration em <code className="font-mono">supabase/migrations/001_init.sql</code> e preencher o{' '}
        <code className="font-mono">.env.local</code>. Depois, recarregue a página. Veja também{' '}
        <Link className="underline" href="/professor/entrar">
          o acesso do professor
        </Link>
        .
      </p>
    </Notice>
  );
}
