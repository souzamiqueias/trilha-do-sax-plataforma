import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Next.js 16: o arquivo de middleware foi renomeado para proxy.
// Apenas atualiza a sessão; o controle de papel (aluno/professor) é feito
// nos layouts das rotas. Sem as env vars do Supabase, o usuário é tratado
// como não logado e as rotas protegidas redirecionam para o login.
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  if (!url || !anonKey) return supabaseResponse;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  // As próprias páginas de login não redirecionam (senão haveria loop).
  if (!user && path !== '/login' && path !== '/professor/entrar') {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = path.startsWith('/professor') ? '/professor/entrar' : '/login';
    return NextResponse.redirect(redirectUrl);
  }
  return supabaseResponse;
}

export const config = {
  matcher: ['/aluno/:path*', '/professor/:path*'],
};
