'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import PasswordField from '@/components/PasswordField';

/**
 * Página de destino do link de recuperação de senha.
 * O cliente Supabase detecta sozinho a sessão de recuperação na URL
 * (token no hash ou código PKCE) ao ser criado; aqui só confirmamos que a
 * sessão existe antes de mostrar o formulário. Sem sessão válida, o link
 * expirou ou já foi usado — o aluno pede outro em /recuperar-senha.
 */
export default function ResetPasswordPage() {
  const [status, setStatus] = useState<'checking' | 'ready' | 'invalid' | 'done'>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let settled = false;
    const markReady = () => {
      if (!settled) {
        settled = true;
        setStatus('ready');
      }
    };
    // Sessão de recuperação já detectada na URL pelo cliente.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) markReady();
    });
    // O evento PASSWORD_RECOVERY dispara quando o link é processado.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') markReady();
    });
    // Sem sessão depois de um tempo: link inválido ou expirado.
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        setStatus('invalid');
      }
    }, 5000);
    return () => {
      subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('As senhas não são iguais. Digite a mesma senha nos dois campos.');
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError('Não consegui trocar a senha. O link pode ter expirado — peça outro.');
      return;
    }
    // Encerra a sessão temporária da recuperação; o aluno entra com a senha nova.
    await supabase.auth.signOut();
    setStatus('done');
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="text-center text-4xl">🔑</p>
      <h1 className="mt-2 text-center text-3xl font-extrabold">Criar senha nova</h1>

      {status === 'checking' && (
        <p className="mt-6 text-center text-sm text-stone-600">Verificando o link…</p>
      )}

      {status === 'invalid' && (
        <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-bold">Este link não vale mais.</p>
          <p className="mt-1">
            O link de recuperação vale por 1 hora e só pode ser usado uma vez. Peça um link novo.
          </p>
          <p className="mt-4 text-center">
            <Link href="/recuperar-senha" className="font-bold text-leaf-dark underline">
              Pedir outro link
            </Link>
          </p>
        </div>
      )}

      {status === 'done' && (
        <div className="mt-6 rounded-xl bg-leaf-light/60 p-4 text-sm font-bold text-green-900">
          <p>Senha trocada! Anote ela num lugar seguro.</p>
          <p className="mt-4 text-center">
            <Link href="/login" className="font-bold text-leaf-dark underline">
              Entrar com a senha nova
            </Link>
          </p>
        </div>
      )}

      {status === 'ready' && (
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
          <PasswordField
            label="Senha nova (mínimo 6 caracteres)"
            value={password}
            onChange={setPassword}
            placeholder="Crie uma senha nova"
            minLength={6}
            autoComplete="new-password"
          />
          <PasswordField
            label="Repetir a senha nova"
            value={confirm}
            onChange={setConfirm}
            placeholder="Digite a senha de novo"
            minLength={6}
            autoComplete="new-password"
          />
          {error && <p className="text-sm font-bold text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
          >
            {loading ? 'Trocando…' : 'Trocar a senha'}
          </button>
        </form>
      )}
    </main>
  );
}
