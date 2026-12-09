-- Trilha do Sax — esquema inicial (MVP)
-- Rodar no Supabase: Dashboard → SQL Editor → New query → colar e Run.
-- Tabelas de dados do aluno/professor. O conteúdo do curso (lições, missões,
-- quizzes) vive no código (lib/content.ts) — o banco guarda só o progresso.
--
-- SEGURANÇA (revisão técnica, sem nenhuma política genérica FOR ALL):
-- - Aluno: SELECT só das próprias linhas. O aluno NÃO tem INSERT em
--   nenhuma tabela: consents, mission_progress, quiz_attempts e
--   recordings só são escritos pelas server actions com a chave
--   service_role, depois de validação no servidor. Sem isso, um aluno
--   poderia inserir progresso falso direto no banco, sem passar pela
--   interface (ex.: missão concluída, quiz com nota máxima, gravação
--   fictícia, consentimento alterado) e avançar na trilha sem fazer nada.
-- - XP, minutos de prática, dificuldades e recomendações: SÓ via funções
--   SECURITY DEFINER (award_xp, add_activity_minutes,
--   increment_difficulty, add_recommendation_once). Essas funções só podem
--   ser executadas com a chave service_role (revogado o EXECUTE de anon e
--   authenticated) — ou seja, só as server actions do servidor as chamam.
--   Elas são atômicas (INSERT ... ON CONFLICT DO NOTHING / DO UPDATE) e
--   idempotentes: requisições simultâneas não duplicam recompensas.
-- - Aprovar gravação, conceder Ouro, desbloquear lições e escrever notas do
--   professor: SÓ via server actions com a chave service_role (nunca no
--   navegador). Por isso SUPABASE_SERVICE_ROLE_KEY é OBRIGATÓRIA em
--   produção (variável de ambiente no deploy) — sem ela, XP, aprovações,
--   Ouro e desbloqueios falham de forma controlada.
-- - A chave service_role NUNCA aparece no código do cliente.
-- - Ninguém pode se promover a professor sozinho (trigger abaixo).

-- ============ profiles ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  role text not null default 'student' check (role in ('student', 'teacher')),
  instrument text check (instrument in ('alto', 'tenor')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Função auxiliar: é professor? Fica AQUI, depois da tabela `profiles`:
-- funções LANGUAGE sql têm o corpo validado na criação, então definir
-- antes da tabela quebra a migração num banco novo (ERROR 42P01).
-- Todas as políticas abaixo usam esta função.
create or replace function public.is_teacher()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'teacher'
  );
$$;

drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select
  using (id = auth.uid() or public.is_teacher());

drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles for insert
  with check (id = auth.uid());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update
  using (id = auth.uid() or public.is_teacher())
  with check (id = auth.uid() or public.is_teacher());

-- Ninguém pode se promover a professor sozinho (só via SQL do painel ou
-- service_role). O trigger bloqueia troca de role feita por um usuário comum.
create or replace function public.forbid_role_self_change()
returns trigger
language plpgsql
as $$
begin
  if old.role is distinct from new.role and auth.uid() is not null then
    raise exception 'Troca de papel não permitida por aqui.';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_forbid_role_self_change on public.profiles;
create trigger trg_forbid_role_self_change
  before update of role on public.profiles
  for each row execute function public.forbid_role_self_change();

-- Cria o perfil automaticamente quando um usuário se cadastra.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, name, instrument, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'instrument', ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists trg_handle_new_user on auth.users;
create trigger trg_handle_new_user
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ mission_progress ============
create table if not exists public.mission_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  mission_id text not null,
  xp_awarded int not null default 0,
  completed_at timestamptz not null default now(),
  unique (student_id, mission_id)
);
alter table public.mission_progress enable row level security;
drop policy if exists "mp_all" on public.mission_progress;
drop policy if exists "mp_select" on public.mission_progress;
create policy "mp_select" on public.mission_progress for select
  using (student_id = auth.uid() or public.is_teacher());
drop policy if exists "mp_insert" on public.mission_progress;
-- SEM política de INSERT para o aluno: o progresso só é registrado pela
-- server action (service_role) depois de validar missão e lição desbloqueada.
-- O aluno nunca insere direto em mission_progress.
-- Sem UPDATE/DELETE: o progresso só é registrado pela server action
-- completeMission; o XP em si é concedido pela função award_xp.

-- ============ quiz_attempts (refazer é livre; nada fica bloqueado) ============
-- A pontuação é calculada NO SERVIDOR (lib/actions.ts, a partir do gabarito
-- em lib/content.ts). O aluno nunca insere tentativas direto no banco: sem
-- política de INSERT, a tentativa só é registrada pela server action
-- submitQuiz (service_role). Não pode alterar o resultado depois (sem UPDATE).
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  mission_id text not null,
  score int not null,
  total int not null,
  passed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.quiz_attempts enable row level security;
drop policy if exists "qa_all" on public.quiz_attempts;
drop policy if exists "qa_select" on public.quiz_attempts;
create policy "qa_select" on public.quiz_attempts for select
  using (student_id = auth.uid() or public.is_teacher());
drop policy if exists "qa_insert" on public.quiz_attempts;
-- SEM política de INSERT para o aluno (ver comentário acima).
-- Sem UPDATE/DELETE: o resultado de um quiz não pode ser reescrito.

-- ============ xp_events (recompensas diárias valem 1x por dia corrido) ============
-- Escrita SOMENTE pela função award_xp (SECURITY DEFINER, service_role).
-- Não existe nenhuma política de INSERT/UPDATE/DELETE para o aluno.
create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('mission', 'lesson_bonus', 'reinforcement', 'free_practice', 'quiz')),
  amount int not null,
  ref_id text,
  day date not null,
  created_at timestamptz not null default now()
);
alter table public.xp_events enable row level security;
drop policy if exists "xp_all" on public.xp_events;
drop policy if exists "xp_select" on public.xp_events;
create policy "xp_select" on public.xp_events for select
  using (student_id = auth.uid() or public.is_teacher());
create index if not exists xp_events_student_day on public.xp_events (student_id, day);
-- Identidade da recompensa: (aluno, tipo, referência). A referência é o id
-- da missão/lição, ou "day:AAAA-MM-DD" para a recompensa diária de prática
-- livre. O índice único torna a concessão atômica: duas requisições
-- simultâneas só inserem uma vez.
update public.xp_events set ref_id = 'day:' || day::text where ref_id is null;
delete from public.xp_events a using public.xp_events b
  where a.id > b.id
    and a.student_id = b.student_id
    and a.kind = b.kind
    and a.ref_id = b.ref_id;
create unique index if not exists xp_events_award_unique
  on public.xp_events (student_id, kind, ref_id);

-- ============ activity_days (1 linha por dia: minutos zeram a cada novo dia) ============
-- Escrita SOMENTE pela função add_activity_minutes (SECURITY DEFINER,
-- service_role): INSERT ... ON CONFLICT DO UPDATE soma os minutos de forma
-- atômica. Não existe política de INSERT/UPDATE/DELETE para o aluno.
create table if not exists public.activity_days (
  student_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  minutes int not null default 0,
  primary key (student_id, day)
);
alter table public.activity_days enable row level security;
drop policy if exists "ad_all" on public.activity_days;
drop policy if exists "ad_select" on public.activity_days;
create policy "ad_select" on public.activity_days for select
  using (student_id = auth.uid() or public.is_teacher());

-- ============ recordings ============
-- A gravação só é registrada pela server action submitRecording
-- (service_role), depois de validar missão, lição, arquivo e consentimento.
-- O aluno nunca insere direto em recordings: sem política de INSERT.
-- Aprovar/pedir revisão é só via server action (service_role): não há
-- política de UPDATE para o aluno.
create table if not exists public.recordings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  mission_id text not null,
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'revision')),
  teacher_feedback text,
  self_assessment jsonb,
  created_at timestamptz not null default now()
);
alter table public.recordings enable row level security;
drop policy if exists "rec_all" on public.recordings;
drop policy if exists "rec_select" on public.recordings;
create policy "rec_select" on public.recordings for select
  using (student_id = auth.uid() or public.is_teacher());
drop policy if exists "rec_insert" on public.recordings;
-- SEM política de INSERT para o aluno (ver comentário acima).
-- Sem UPDATE/DELETE para o aluno.

-- ============ reference_audios (áudios/vídeos enviados pelo professor) ============
create table if not exists public.reference_audios (
  id uuid primary key default gen_random_uuid(),
  lesson_id text,
  mission_id text,
  note_label text,
  instrument text not null check (instrument in ('alto', 'tenor', 'teacher')),
  media_type text not null default 'audio' check (media_type in ('audio', 'video')),
  kind text not null default 'exercise' check (kind in ('note', 'exercise', 'embouchure_demo')),
  storage_path text not null,
  created_at timestamptz not null default now()
);
alter table public.reference_audios enable row level security;
drop policy if exists "ra_select" on public.reference_audios;
create policy "ra_select" on public.reference_audios for select
  using (auth.uid() is not null);
drop policy if exists "ra_insert" on public.reference_audios;
create policy "ra_insert" on public.reference_audios for insert
  with check (public.is_teacher());
drop policy if exists "ra_delete" on public.reference_audios;
create policy "ra_delete" on public.reference_audios for delete
  using (public.is_teacher());
-- Sem UPDATE: referências são reenviadas, não editadas.

-- ============ mastery_validations (Ouro = validação do professor) ============
-- Escrita SOMENTE via server action (service_role). O aluno nunca concede
-- Ouro a si mesmo: não há nenhuma política de INSERT/UPDATE/DELETE.
create table if not exists public.mastery_validations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id text not null,
  validated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);
alter table public.mastery_validations enable row level security;
drop policy if exists "mv_all" on public.mastery_validations;
drop policy if exists "mv_select" on public.mastery_validations;
create policy "mv_select" on public.mastery_validations for select
  using (student_id = auth.uid() or public.is_teacher());

-- ============ unlocks (liberação manual do professor) ============
-- Escrita SOMENTE via server action (service_role). O aluno nunca desbloqueia
-- lições sozinho: não há nenhuma política de INSERT/UPDATE/DELETE.
create table if not exists public.unlocks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id text not null,
  unlocked_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);
alter table public.unlocks enable row level security;
drop policy if exists "un_all" on public.unlocks;
drop policy if exists "un_select" on public.unlocks;
create policy "un_select" on public.unlocks for select
  using (student_id = auth.uid() or public.is_teacher());

-- ============ difficulty_flags (sistema adaptativo por regras) ============
-- Escrita SOMENTE pela função increment_difficulty (SECURITY DEFINER,
-- service_role). Não há política de INSERT/UPDATE/DELETE para o aluno.
create table if not exists public.difficulty_flags (
  student_id uuid not null references public.profiles(id) on delete cascade,
  difficulty_key text not null,
  count int not null default 0,
  last_seen timestamptz not null default now(),
  primary key (student_id, difficulty_key)
);
alter table public.difficulty_flags enable row level security;
drop policy if exists "df_all" on public.difficulty_flags;
drop policy if exists "df_select" on public.difficulty_flags;
create policy "df_select" on public.difficulty_flags for select
  using (student_id = auth.uid() or public.is_teacher());

-- ============ recommendations (sugestões adaptativas) ============
-- Escrita SOMENTE pela função add_recommendation_once (SECURITY DEFINER,
-- service_role). A dispensa é feita pela server action dismissRecommendation
-- (service_role). Não há política de INSERT/UPDATE/DELETE para o aluno.
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  difficulty_key text not null,
  title text not null,
  body text not null,
  status text not null default 'active' check (status in ('active', 'done', 'dismissed')),
  created_at timestamptz not null default now()
);
alter table public.recommendations enable row level security;
drop policy if exists "rc_all" on public.recommendations;
drop policy if exists "rc_select" on public.recommendations;
create policy "rc_select" on public.recommendations for select
  using (student_id = auth.uid() or public.is_teacher());
create unique index if not exists recommendations_active_unique
  on public.recommendations (student_id, difficulty_key, status);

-- ============ teacher_notes (observações + rascunhos pós-aula) ============
-- O aluno lê as próprias notas (o resumo pós-aula é para ele também), mas
-- nunca escreve: não há política de INSERT/UPDATE/DELETE para o aluno.
create table if not exists public.teacher_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid references public.profiles(id),
  kind text not null default 'observation' check (kind in ('observation', 'lesson_summary')),
  content text not null,
  created_at timestamptz not null default now()
);
alter table public.teacher_notes enable row level security;
drop policy if exists "tn_teacher" on public.teacher_notes;
drop policy if exists "tn_select" on public.teacher_notes;
create policy "tn_select" on public.teacher_notes for select
  using (student_id = auth.uid() or public.is_teacher());

-- ============ consents (aviso de consentimento para gravações) ============
create table if not exists public.consents (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  recording_consent boolean not null default false,
  consented_at timestamptz
);
alter table public.consents enable row level security;
drop policy if exists "cs_all" on public.consents;
drop policy if exists "cs_select" on public.consents;
create policy "cs_select" on public.consents for select
  using (student_id = auth.uid() or public.is_teacher());
-- O aluno NÃO tem INSERT nem UPDATE em `consents`: o registro é feito
-- somente pela server action `saveConsent` (service_role). Assim o aluno
-- não consegue alterar o próprio registro depois de dado — nem apagar o
-- consentimento, nem mudar a data. As linhas `drop policy` abaixo removem
-- as políticas antigas de escrita caso a migração seja reaplicada num
-- banco que já as tenha.
drop policy if exists "cs_insert" on public.consents;
drop policy if exists "cs_update" on public.consents;

-- ============ Funções atômicas (SECURITY DEFINER, só service_role) ============
-- Chamadas SOMENTE pelas server actions (lib/actions.ts), com o cliente
-- service_role. O EXECUTE é revogado de anon/authenticated: um aluno não
-- consegue chamá-las direto pelo navegador, nem com o próprio id.
-- Dentro da função, auth.role() = 'service_role' é verificado de novo
-- (segunda camada de proteção).

-- Concede XP uma única vez por (aluno, tipo, referência). Retorna true se
-- concedeu, false se já existia (requisição simultânea ou repetida).
create or replace function public.award_xp(
  p_student_id uuid,
  p_kind text,
  p_amount int,
  p_ref_id text,
  p_day date
)
returns boolean
language plpgsql
security definer
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Somente o servidor pode conceder XP.';
  end if;
  if p_student_id is null or p_ref_id is null or p_ref_id = '' then
    raise exception 'Parâmetros inválidos.';
  end if;
  if p_amount < 1 or p_amount > 100 then
    raise exception 'Valor de XP inválido.';
  end if;
  insert into public.xp_events (student_id, kind, amount, ref_id, day)
  values (p_student_id, p_kind, p_amount, p_ref_id, p_day)
  on conflict (student_id, kind, ref_id) do nothing;
  return found;
end;
$$;
revoke all on function public.award_xp(uuid, text, integer, text, date) from public;
grant execute on function public.award_xp(uuid, text, integer, text, date) to service_role;

-- Soma minutos ao dia do aluno de forma atômica (1 linha por dia).
-- Retorna o total de minutos do dia depois da soma.
create or replace function public.add_activity_minutes(
  p_student_id uuid,
  p_day date,
  p_minutes int
)
returns integer
language plpgsql
security definer
as $$
declare
  v_minutes int;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Somente o servidor pode registrar atividade.';
  end if;
  if p_minutes < 1 or p_minutes > 180 then
    raise exception 'Minutos inválidos.';
  end if;
  insert into public.activity_days (student_id, day, minutes)
  values (p_student_id, p_day, p_minutes)
  on conflict (student_id, day)
  do update set minutes = public.activity_days.minutes + excluded.minutes
  returning minutes into v_minutes;
  return v_minutes;
end;
$$;
revoke all on function public.add_activity_minutes(uuid, date, integer) from public;
grant execute on function public.add_activity_minutes(uuid, date, integer) to service_role;

-- Incrementa o contador de uma dificuldade de forma atômica e devolve
-- a contagem nova (a recomendação nasce a partir da 2ª ocorrência).
create or replace function public.increment_difficulty(
  p_student_id uuid,
  p_key text
)
returns integer
language plpgsql
security definer
as $$
declare
  v_count int;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Somente o servidor pode registrar dificuldades.';
  end if;
  if p_key is null or p_key = '' then
    raise exception 'Chave inválida.';
  end if;
  insert into public.difficulty_flags (student_id, difficulty_key, count, last_seen)
  values (p_student_id, p_key, 1, now())
  on conflict (student_id, difficulty_key)
  do update set count = public.difficulty_flags.count + 1, last_seen = now()
  returning count into v_count;
  return v_count;
end;
$$;
revoke all on function public.increment_difficulty(uuid, text) from public;
grant execute on function public.increment_difficulty(uuid, text) to service_role;

-- Cria a recomendação uma única vez por (aluno, dificuldade, status).
-- Retorna true se criou, false se já existia uma ativa.
create or replace function public.add_recommendation_once(
  p_student_id uuid,
  p_key text,
  p_title text,
  p_body text
)
returns boolean
language plpgsql
security definer
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Somente o servidor pode criar recomendações.';
  end if;
  insert into public.recommendations (student_id, difficulty_key, title, body, status)
  values (p_student_id, p_key, p_title, p_body, 'active')
  on conflict (student_id, difficulty_key, status) do nothing;
  return found;
end;
$$;
revoke all on function public.add_recommendation_once(uuid, text, text, text) from public;
grant execute on function public.add_recommendation_once(uuid, text, text, text) to service_role;

-- ============ Storage (arquivos privados) ============
insert into storage.buckets (id, name, public)
values ('recordings', 'recordings', false),
       ('reference-audios', 'reference-audios', false)
on conflict (id) do nothing;

-- Limites do bucket de gravações, impostos no próprio Storage (não só na
-- interface): no máximo 10 MB por arquivo e só áudio. O upload é recusado
-- pelo Storage antes mesmo de chegar à validação do servidor.
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array[
      'audio/webm', 'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg',
      'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/flac', 'audio/x-flac'
    ]
where id = 'recordings';

-- Gravações: o aluno grava na própria pasta; professor lê tudo.
-- O upload é condicionado ao consentimento e a no máximo 5 arquivos órfãos
-- (enviados e nunca associados a uma gravação): sem isso, um aluno poderia
-- encher o armazenamento com uploads de 10 MB sem concluir nenhuma missão.
-- Arquivos associados a uma gravação (public.recordings) não contam no teto.
drop policy if exists "rec_storage_insert" on storage.objects;
create policy "rec_storage_insert" on storage.objects for insert
  with check (
    bucket_id = 'recordings'
    and auth.uid()::text = (storage.foldername(name))[1]
    and exists (
      select 1 from public.consents c
      where c.student_id = auth.uid() and c.recording_consent
    )
    and (
      select count(*) from storage.objects o
      where o.bucket_id = 'recordings'
        and o.owner = auth.uid()
        and not exists (
          select 1 from public.recordings r where r.storage_path = o.name
        )
    ) < 5
  );
drop policy if exists "rec_storage_select" on storage.objects;
create policy "rec_storage_select" on storage.objects for select
  using (
    bucket_id = 'recordings'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.is_teacher())
  );

-- Áudios de referência: só o professor envia; qualquer usuário logado lê.
drop policy if exists "ref_storage_insert" on storage.objects;
create policy "ref_storage_insert" on storage.objects for insert
  with check (bucket_id = 'reference-audios' and public.is_teacher());
drop policy if exists "ref_storage_select" on storage.objects;
create policy "ref_storage_select" on storage.objects for select
  using (bucket_id = 'reference-audios' and auth.uid() is not null);
drop policy if exists "ref_storage_delete" on storage.objects;
create policy "ref_storage_delete" on storage.objects for delete
  using (bucket_id = 'reference-audios' and public.is_teacher());

-- ============ Privilégios de tabela (OBRIGATÓRIO) ============
-- Tabelas criadas via SQL não recebem privilégios automaticamente no
-- Supabase: sem estes GRANTs, o PostgREST devolve 42501 ("permission
-- denied") até para o aluno ler a PRÓPRIA linha — e até o service_role
-- falha nas escritas do servidor. As políticas RLS acima continuam sendo
-- quem restringe o acesso por linha (aluno só vê/escreve o que a política
-- permite); o GRANT apenas habilita a tabela para o papel.
-- As funções RPC (award_xp etc.) NÃO entram aqui: continuam com EXECUTE
-- só para service_role, como definido acima.
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
