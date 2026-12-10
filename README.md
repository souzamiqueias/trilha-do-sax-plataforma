# Trilha do Sax — Plataforma (MVP)

Aplicativo web real do método de saxofone do professor Miquéias: contas de aluno com
login, painel do professor, banco de dados, gravações, XP, sequência de dias, mapa de
competências e sistema adaptativo por regras.

**O que este MVP cobre:** Mundos 0 e 1 do Primeiro Ciclo (Aulas 1–6). As 61 aulas seguem
como referência de currículo — o progresso do aluno é por competências (som e técnica,
leitura musical, ritmo, percepção auditiva, repertório, interpretação).

**O que o app NÃO faz (de propósito):** não avalia afinação ou ritmo automaticamente —
a execução é avaliada por gravação + autoavaliação do aluno e pela validação do professor.
O Ouro de cada lição só é dado pelo professor. O app também **não fiscaliza a prática**:
missões de ouvir, praticar e dedilhado são declaradas pelo aluno — é uma decisão
pedagógica assumida (autoavaliação + validação do professor na aula), não uma falha
a corrigir com vigilância. O quiz é corrigido no servidor só depois do envio: o
navegador nunca recebe o gabarito, então não dá para acertar por tentativa e erro.

## Tecnologias (tudo no plano gratuito)

- **Next.js 16 (App Router)** — o site/aplicativo em si
- **Supabase (plano gratuito)** — login (Auth), banco de dados (Postgres) e arquivos (Storage)
- **Netlify (plano gratuito)** — hospedagem com URL pública (permite uso comercial; ver a
  seção "Gratuidade" abaixo)

Nenhum serviço pago é necessário. O sistema adaptativo é por regras (sem IA paga).

## Rodar no seu computador (desenvolvimento)

Pré-requisitos: Node.js 20.9 ou mais novo instalado (o Next.js 16 exige no mínimo 20.9).

```bash
# 1. Entrar na pasta do projeto (a pasta extraída do ZIP)
cd trilha-do-sax-plataforma

# 2. Instalar as dependências (só na primeira vez)
npm install

# 3. Criar o arquivo com as chaves do Supabase
cp .env.example .env.local
# ... e preencher com os valores do passo 2 do deploy abaixo

# 4. Rodar o servidor local
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

Outros comandos:

```bash
npm run build   # confere se o projeto compila (usado antes do deploy)
npm run start   # roda a versão compilada (produção local)
npm run lint    # confere o código
```

## Deploy passo a passo (com a ajuda do Muse)

Você vai precisar de duas contas gratuitas: **Supabase** e **Netlify** (hospedagem — ver a
seção "Gratuidade" abaixo: a Vercel gratuita é só para uso não comercial; a Netlify gratuita
permite uso comercial). Não precisa saber programar — siga os passos e peça ajuda ao Muse
em qualquer ponto.

### Passo 1 — Criar o projeto no Supabase (gratuito)

1. Acesse [supabase.com](https://supabase.com) e crie uma conta (pode entrar com o Google).
2. Clique em **New project**.
3. Escolha um nome (ex.: `trilha-do-sax`), crie uma senha forte para o banco e anote-a.
4. Escolha a região mais próxima (ex.: **South America (São Paulo)**).
5. Aguarde o projeto ser criado (1–2 minutos).

### Passo 2 — Pegar as chaves do Supabase

1. No painel do projeto, vá em **Project Settings** (ícone de engrenagem, no canto inferior esquerdo) → **API**.
2. Copie dois valores:
   - **Project URL** (ex.: `https://abcdefgh.supabase.co`)
   - **anon public** (uma chave longa começando com `eyJ...`)
3. Guarde-os — você vai colá-los no arquivo `.env.local` (local) e nas variáveis da Netlify (deploy).

### Passo 3 — Criar as tabelas (rodar a migration)

1. No painel do Supabase, vá em **SQL Editor** (menu lateral) → **New query**.
2. Abra o arquivo `supabase/migrations/001_init.sql` deste projeto, copie **todo** o conteúdo e cole no editor.
3. Clique em **Run**. Se aparecer "Success. No rows returned", deu certo.
4. Confira em **Table Editor**: devem existir as tabelas `profiles`, `mission_progress`,
   `quiz_attempts`, `xp_events`, `activity_days`, `recordings`, `reference_audios`,
   `mastery_validations`, `unlocks`, `difficulty_flags`, `recommendations`,
   `teacher_notes` e `consents`. Em **Storage**, devem existir os buckets `recordings` e
   `reference-audios` (privados).

### Passo 4 — Criar a conta do professor

1. Rode o site localmente (`npm run dev`) ou depois do deploy, e crie uma conta normal em
   **Criar conta** com o e-mail do professor.
2. No Supabase, vá em **SQL Editor** → **New query** e rode (trocando o e-mail):

```sql
update public.profiles set role = 'teacher' where email = 'professor@exemplo.com';
```

3. Pronto: esse e-mail passa a entrar pelo **Acesso do professor** (`/professor/entrar`) e vê
   o Teacher Studio. Alunos continuam entrando pelo login normal.

> **Alternativa automática (opcional):** se preferir, configure no `.env.local` e na Netlify as
> variáveis `TEACHER_EMAIL` (o e-mail do professor) e `SUPABASE_SERVICE_ROLE_KEY` (a chave
> `service_role`, em Project Settings → API — **nunca** exponha esta chave no navegador).
> Com as duas configuradas, a conta é promovida a professor sozinha no primeiro login —
> mas só se o e-mail já estiver confirmado. Para os primeiros testes, prefira a promoção
> manual pelo SQL acima: é mais simples de conferir e não depende da confirmação de e-mail.

### Passo 5 — Confirmação de e-mail (só desligar para testes)

Por padrão, o Supabase exige que o aluno clique num link de confirmação enviado por e-mail
antes de entrar. **Para testes controlados** (você e poucos alunos de confiança), pode
desligar temporariamente:

1. No Supabase, vá em **Authentication** → **Sign In / Providers** → **Email**.
2. Desligue a opção **Confirm email**.
3. Assim, o aluno cria a conta e já entra direto.

**Não deixe desligado como configuração definitiva:** com alunos reais usando o sistema,
a confirmação de e-mail deve ficar ligada e o envio de e-mails do Supabase configurado
corretamente (domínio/remetente próprios), para garantir que só o dono do e-mail cria a
conta. (Se preferir manter a confirmação ligada desde o início, o app já mostra a mensagem
"confira seu e-mail" — mas a entrega desses e-mails depende da configuração do Supabase.)

### Passo 6 — Publicar na Netlify (gratuito, permite uso comercial)

> **Por que Netlify e não Vercel:** o plano gratuito da Vercel (Hobby) é só para uso
> pessoal e não comercial. Como a Trilha do Sax faz parte da atividade profissional do
> professor, a hospedagem gratuita correta é a Netlify, cujo plano gratuito permite uso
> comercial. (Se preferir a Vercel, o plano correto é o Pro, US$ 20/mês.)

1. Acesse [netlify.com](https://netlify.com) e crie uma conta (pode entrar com o GitHub ou Google).
2. **Se o projeto estiver no GitHub:** clique em **Add new site → Import an existing project**,
   escolha o repositório e clique em **Deploy**. (O projeto inclui `netlify.toml` com o plugin
   do Next.js; confira o deploy log caso algo falhe.)
3. **Se o projeto NÃO estiver no GitHub:** instale a CLI da Netlify (`npm i -g netlify-cli`),
   rode `netlify login` e depois, dentro da pasta do projeto (`trilha-do-sax-plataforma`), rode `netlify deploy --build --prod`
   e siga as perguntas.
4. **Antes do deploy**, adicione as variáveis de ambiente (em **Site settings → Environment
   variables** ou via CLI):
   - `NEXT_PUBLIC_SUPABASE_URL` = a Project URL do passo 2
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = a chave anon do passo 2
   - `SUPABASE_SERVICE_ROLE_KEY` = a chave service_role (Project Settings → API) — **obrigatória
     em produção**: sem ela, missões, quizzes, gravações, XP, aprovações, Ouro, desbloqueios e
     notas do professor não funcionam (o app abre, mas essas operações falham). Ela também é
     necessária no `.env.local` para testar missões, quizzes e gravações no computador.
   - (opcional) `TEACHER_EMAIL` — ver passo 4.
5. Em 1–2 minutos você recebe a URL pública (ex.:
   `https://trilha-do-sax.netlify.app`).
6. Abra a URL, crie a conta do professor (passo 4) e teste: crie uma conta de aluno, faça uma
   missão, grave um áudio e aprove no painel do professor.

Depois de qualquer mudança no código, é só fazer um novo deploy (no GitHub, basta enviar o
código — a Netlify publica sozinha; na CLI, rode `netlify deploy --build --prod` de novo).

## Estrutura do projeto

```
trilha-do-sax-plataforma/
├── app/                    # Páginas (Next.js App Router)
│   ├── page.tsx            # Página inicial
│   ├── layout.tsx          # Layout raiz
│   ├── globals.css         # Estilos globais (Tailwind)
│   ├── favicon.ico
│   ├── login/page.tsx      # Login do aluno (com Mostrar senha e Esqueci a senha)
│   ├── cadastro/page.tsx   # Cadastro do aluno (escolhe alto/tenor)
│   ├── recuperar-senha/page.tsx  # Pede o link de recuperação por e-mail
│   ├── redefinir-senha/page.tsx  # Cria a senha nova (link do e-mail, vale 1h)
│   ├── aluno/
│   │   ├── layout.tsx      # Guarda de login da área do aluno
│   │   ├── page.tsx        # Trilha (mundos, XP, sequência, recomendações)
│   │   ├── competencias/page.tsx  # Mapa de competências
│   │   ├── licao/[id]/page.tsx    # Lição e suas missões
│   │   ├── missao/[id]/page.tsx   # Execução de uma missão
│   │   ├── mundo/[id]/page.tsx    # Mundo e suas lições
│   │   └── pratica/page.tsx       # Prática livre (metrônomo + registro)
│   └── professor/
│       ├── entrar/page.tsx        # Login do professor (FORA do guarda — ver layout da área)
│       └── (area)/               # Grupo de rotas: páginas logadas do professor
│           ├── layout.tsx      # Guarda de login do professor
│           ├── page.tsx        # Teacher Studio (lista de alunos)
│           ├── aluno/[id]/page.tsx    # Perfil do aluno (observações, resumo)
│           └── audios/page.tsx        # Áudios e vídeos de referência
├── components/             # Componentes de interface
│   ├── ui.tsx              # Card, ProgressBar, SectionTitle, LevelBadge
│   ├── PasswordField.tsx   # Campo de senha com Mostrar/Ocultar
│   ├── MissionRunner.tsx   # Executa uma missão (Ouvir → Praticar → Check)
│   ├── ReferencePlayer.tsx # Player de referência (sintetizado ou gravação)
│   ├── Metronome.tsx       # Metrônomo com lookahead
│   ├── Quiz.tsx            # Quiz (correção no servidor)
│   ├── Recorder.tsx        # Gravação + autoavaliação
│   ├── FingeringDiagram.tsx    # Animação de dedilhados
│   ├── RhythmFigures.tsx       # Figuras rítmicas em SVG
│   ├── SustainExercise.tsx     # Exercício visual de sustentação
│   ├── ClapAlong.tsx           # Palmas com metrônomo
│   ├── FreePracticeForm.tsx    # Registro da prática livre
│   ├── InstrumentSwitcher.tsx  # Troca alto/tenor
│   ├── TeacherMediaSlot.tsx    # Vídeos de embocadura da lição
│   ├── TeacherStudentPanel.tsx # Painel do aluno (professor)
│   ├── ReferenceUploadForm.tsx # Envio de áudios/vídeos de referência
│   ├── DeleteReferenceButton.tsx
│   ├── DismissRecommendationButton.tsx
│   └── SignOutButton.tsx
├── lib/
│   ├── content.ts          # Currículo: Mundos 0 e 1, lições, missões, quizzes
│   ├── actions.ts          # Server actions (validação, XP, gravações, professor)
│   ├── gamification.ts     # Regras de XP, meta diária e sequência (streak)
│   ├── adaptive.ts         # Sistema adaptativo por regras (3 exercícios progressivos)
│   ├── progress.ts         # Estado do aluno: níveis, desbloqueio, competências
│   ├── reference.ts        # Busca de áudios de referência (missão → aula)
│   ├── types.ts            # Tipos (lição, missão, competência, gravação…)
│   ├── audio/
│   │   ├── engine.ts       # Motor musical (sequenciador, metrônomo, lookahead)
│   │   └── notes.ts        # Transposição alto/tenor e dedilhados
│   └── supabase/
│       ├── client.ts       # Cliente Supabase (navegador)
│       └── server.ts       # Clientes Supabase (servidor: sessão e service_role)
├── planos/                 # Documentos pedagógicos (cópias incluídas no projeto)
│   ├── plano-de-curso-saxofone.md
│   └── roteiro-aula-1-experimental.md
├── public/                 # Arquivos estáticos (ícones do template Next.js)
├── supabase/
│   └── migrations/
│       └── 001_init.sql   # Esquema do banco (tabelas, RLS, funções atômicas, storage)
├── netlify.toml            # Configuração de deploy na Netlify (plugin Next.js)
├── proxy.ts                # Atualização da sessão (Next.js 16 usa "proxy")
├── .env.example            # Modelo das variáveis de ambiente (sem segredos)
├── .gitignore
├── AGENTS.md               # Regras do agente Next.js (gerado pelo create-next-app)
├── DEPLOY-CHECKLIST.md     # Checklist rápido do deploy
├── README.md               # Este arquivo
├── eslint.config.mjs       # Configuração do ESLint
├── next.config.ts          # Configuração do Next.js
├── next-env.d.ts           # Tipos gerados pelo Next.js
├── package.json
├── package-lock.json
└── tsconfig.json
```

## Conteúdo e fontes

O conteúdo das lições vem de `planos/plano-de-curso-saxofone.md` e
`planos/roteiro-aula-1-experimental.md` — cópias incluídas neste projeto
(os originais ficam na pasta `planos/` do método). Método com base em Pozzoli,
Bona, Klose, DeVille, Rubank, Teal e na prática do professor Michael Chagas.
Correções aplicadas: respiração pela boca, de preferência pelos cantos;
transposição alto/tenor (Dó escrito = Mi♭ no alto, Si♭ no tenor); dedilhado
correto da descida; oitava como meta, não obrigação; mini-melodia original
[O], com duas mínimas por compasso e semibreve no final.

## Gratuidade: testes x uso comercial (leia antes do deploy)

- **Testes e desenvolvimento: tudo grátis.** Dá para desenvolver, testar e validar sem gastar nada.
- **Operação comercial: nem tudo é grátis.** A hospedagem gratuita da **Vercel (plano
  Hobby)** é só para uso pessoal e não comercial — como a Trilha do Sax faz parte da
  atividade profissional do professor, o plano correto na Vercel seria o **Pro (US$ 20/mês)**.
  Por isso este guia usa a **Netlify (plano gratuito)**, que permite uso comercial.
- **Supabase gratuito:** 500 MB de banco, 1 GB de arquivos, **50 mil usuários ativos
  mensais** (um mesmo aluno entrando várias vezes no mês conta como um único usuário ativo),
  5 GB de transferência — suficiente para começar com vários alunos. Atenção: **não há
  backups automáticos** e o projeto pode ser **pausado após 7 dias sem uso** (volta com um
  clique). Gravações de áudio são pequenas (algumas centenas de KB cada), mas o limite de
  1 GB precisa ser acompanhado conforme os alunos gravam — preveja limpeza/arquivamento e,
  se preciso, upgrade futuro. **Faça backup manual com regularidade** (Supabase CLI:
  `supabase db dump`) antes de guardar o histórico real dos alunos.
- **E-mail (atenção — ponto que trava o cadastro de alunos reais):** o SMTP padrão do
  Supabase **só envia para e-mails do time do projeto e no máximo 2 e-mails por hora** —
  não serve para confirmar o cadastro de alunos externos nem para recuperação de senha.
  Para alunos reais, **configure um SMTP próprio** em Authentication → SMTP (o Supabase
  gratuito aceita SMTP próprio; há serviços com plano gratuito, ex.: Brevo e Resend).
  Com SMTP próprio, o limite vai para 30 e-mails/hora por padrão (ajustável em
  Authentication → Rate Limits). Sem ele, com a confirmação de e-mail ligada, o aluno
  nem recebe o e-mail de confirmação. Para testes controlados, desligar a confirmação
  (passo 5) resolve; para abrir a alunos reais, o SMTP próprio é obrigatório.
  **Recuperação de senha:** o link do e-mail leva para `/redefinir-senha` — esse
  endereço precisa estar na lista de Redirect URLs permitidas em Authentication → URL
  Configuration, senão o Supabase ignora o destino e o link não abre a página certa.
- **Netlify gratuito — créditos:** o plano gratuito tem **300 créditos por mês** (limite
  rígido, sem compra de créditos extras). Cada deploy de produção custa 15 créditos e
  cada GB de transferência custa 20 créditos; **quando os créditos acabam, o site é
  pausado até o próximo ciclo**. Para um piloto com poucos alunos, sobra — mas evite
  deploys de produção a toda hora: agrupe as mudanças e use os previews de deploy para
  testar (previews não custam créditos).
- **Backup do banco:** toda semana, aos domingos por volta das 20:00, roda
  automaticamente o script `goals/saxophone-teaching-method-and-app/hidden_files/backup-supabase.py`
  (cron `trilha-do-sax-weekly-backup`), que exporta via API as 13 tabelas, os
  usuários do Auth e os arquivos dos buckets para
  `hidden_files/backups/<data>/`, mantendo os 4 backups mais recentes. O
  `pg_dump` direto não funciona na máquina onde o backup roda (o proxy de
  saída só permite HTTP/HTTPS), por isso o backup é via API; o esquema vem
  da migration versionada neste repositório. Para restaurar: projeto novo +
  rodar a migration + reinserir os dados dos JSONs + reenviar os arquivos.
  Para rodar manualmente: `python3 backup-supabase.py` (usa a data de hoje).
- **Limpeza de gravações órfãs:** a política do Storage só deixa o aluno ter 5 arquivos
  enviados sem envio da missão, mas arquivos órfãos podem sobrar quando um envio é
  recusado. Para limpar, rode no SQL Editor (o professor, com a chave service_role,
  também pode apagar pelo painel do Storage):

```sql
-- Lista os arquivos do bucket 'recordings' sem gravação associada:
select name from storage.objects
where bucket_id = 'recordings'
  and not exists (select 1 from public.recordings r where r.storage_path = name);
```

  Apague só os que aparecerem nessa lista. Com poucos alunos, conferir isso uma vez
  por mês basta.
- **Parada automática da gravação:** a captura para sozinha aos 9 MB (o gravador
  recebe blocos de 1 em 1 segundo e acompanha o tamanho em tempo real). A trava
  final de 10 MB continua valendo antes do upload.
- **Consentimento:** o registro é feito somente pelo servidor (service_role) — o
  aluno não tem permissão de escrita na tabela `consents` e não consegue alterar
  o próprio registro depois de dado.
- **Privilégios de tabela:** a migração inclui `GRANT`s para `authenticated` e
  `service_role` em todas as tabelas — sem eles o PostgREST devolve 42501 até
  para o aluno ler a própria linha. As políticas RLS continuam sendo quem
  restringe o acesso por linha; os RPCs de XP seguem com EXECUTE só para
  service_role.
- **Referência de custo para profissionalizar:** Vercel Pro US$ 20/mês + Supabase Pro
  US$ 25/mês = **~US$ 45/mês** (antes de impostos e excedentes). Não é necessário agora.

## Licença

Projeto privado do método Trilha do Sax — todos os direitos reservados ao professor Miquéias.
