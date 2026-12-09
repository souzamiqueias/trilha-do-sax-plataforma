# Checklist de deploy — Trilha do Sax (MVP)

Marque cada item conforme for feito. Detalhes de cada passo no `README.md`.

## Supabase (gratuito)

- [ ] Conta criada em supabase.com
- [ ] Projeto criado (região South America — São Paulo)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` copiada (Project Settings → API → Project URL)
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` copiada (Project Settings → API → anon public)
- [ ] `SUPABASE_SERVICE_ROLE_KEY` copiada (Project Settings → API → service_role) — obrigatória em produção (missões, quizzes, gravações, XP, aprovações, Ouro, desbloqueios, notas do professor)
- [ ] Migration `supabase/migrations/001_init.sql` rodada no SQL Editor (Success)
- [ ] Tabelas conferidas no Table Editor (profiles, mission_progress, quiz_attempts, xp_events, activity_days, recordings, reference_audios, mastery_validations, unlocks, difficulty_flags, recommendations, teacher_notes, consents)
- [ ] Buckets `recordings` e `reference-audios` existem no Storage (privados)
- [ ] Confirmação de e-mail: desligada SÓ para testes (Authentication → Email → Confirm email OFF); religar + configurar envio antes de abrir para alunos reais
- [ ] SMTP próprio configurado (Authentication → SMTP) — obrigatório para alunos reais: o SMTP padrão só envia para o time e no máximo 2 e-mails/hora
- [ ] Rotina de backup manual definida (ex.: `supabase db dump` 1x por semana) antes de guardar o histórico real dos alunos

## Conta do professor

- [ ] Conta criada no site com o e-mail do professor
- [ ] SQL de promoção rodado: `update public.profiles set role = 'teacher' where email = '...';`
- [ ] Login do professor testado em `/professor/entrar` (abre o Teacher Studio)
- [ ] `SUPABASE_SERVICE_ROLE_KEY` configurada (obrigatória em produção — ver seção Netlify)
- [ ] (Opcional) `TEACHER_EMAIL` configurado para promoção automática do professor — só promove com e-mail confirmado; prefira o SQL manual nos primeiros testes

## Local (antes do deploy)

- [ ] Node.js 20.9 ou mais novo instalado (`node --version`)
- [ ] `npm install` executado na pasta do projeto (`trilha-do-sax-plataforma`, a pasta extraída do ZIP)
- [ ] `.env.local` criado a partir de `.env.example` e preenchido
- [ ] `npm run build` passa sem erros
- [ ] `npm run dev` abre em http://localhost:3000
- [ ] Cadastro de aluno testado (escolha alto/tenor)
- [ ] Missão da Aula 1 concluída (ouvir, respirar, dedilhado, quiz)
- [ ] Gravação de áudio testada (microfone permitido) + autoavaliação enviada
- [ ] Painel do professor: gravação aparece, aprovar funciona, validação (Ouro) funciona

## Netlify (gratuito, permite uso comercial)

- [ ] Conta criada em netlify.com
- [ ] Projeto importado (GitHub: Add new site → Import an existing project) ou enviado via CLI (`npm i -g netlify-cli`, `netlify login`, `netlify deploy --build --prod`)
- [ ] Variáveis de ambiente configuradas no projeto:
  - [ ] `NEXT_PUBLIC_SUPABASE_URL`
  - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - [ ] `SUPABASE_SERVICE_ROLE_KEY` (obrigatória em produção — XP, aprovações, Ouro, desbloqueios)
  - [ ] (opcional) `TEACHER_EMAIL`
- [ ] Deploy concluído e URL pública recebida
- [ ] URL pública testada: conta do professor, conta de aluno, missão, gravação, aprovação no painel do professor

## Depois do deploy

- [ ] Primeira aluna convidada (Aula 1 experimental)
- [ ] Áudios reais do professor enviados (Teacher Studio → Áudios de referência)
- [ ] Vídeo de embocadura enviado (aparece no espaço reservado da Aula 1)
