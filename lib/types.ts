export type Instrument = 'alto' | 'tenor';
export type Role = 'student' | 'teacher';
export type MissionKind =
  | 'listen' // ouvir referência (sequenciador / áudio do professor)
  | 'practice' // checklist de prática
  | 'quiz' // correção automática
  | 'record' // gravar + autoavaliação
  | 'clap' // palmas com metrônomo
  | 'sustain' // exercício visual de sustentação (nota longa)
  | 'fingering'; // animação de dedilhados/chaves

export type CompetencyId =
  | 'som_tecnica'
  | 'leitura'
  | 'ritmo'
  | 'percepcao'
  | 'repertorio'
  | 'interpretacao';

export interface Competency {
  id: CompetencyId;
  name: string;
  description: string;
  /** Competências que precisam ter ao menos 1 missão concluída antes desta avançar. */
  requires?: CompetencyId[];
}

export interface SeqEvent {
  /** 'note' toca um som; 'rest' é silêncio (pausa) — o exercício de semibreve é 4 tempos tocados + 4 de pausa. */
  type: 'note' | 'rest';
  /** Nome escrito da nota, ex.: 'Dó', 'Si', 'Ré'. O som real depende do instrumento (alto/tenor). */
  note?: string;
  /** Oitava escrita (4 = grave, 5 = médio). Dó grave = oitava 4; Dó do 3º espaço = oitava 5. */
  octave?: number;
  /** Duração em tempos (semibreve = 4, mínima = 2, semínima = 1, colcheia = 0.5). */
  beats: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer: number; // índice da opção correta
  /** Tópico usado pelo sistema adaptativo (ex.: 'troca-do-si'). */
  topic: string;
  explanation: string;
}

/**
 * Pergunta como o navegador a recebe: SEM gabarito e SEM explicação.
 * O gabarito vive só no servidor (lib/content.ts + lib/actions.ts): se a
 * resposta certa chegasse ao navegador, o aluno poderia clicar nas
 * alternativas até acertar e passar no quiz sem aprender. A explicação só
 * volta depois do envio, junto com a correção por pergunta.
 */
export interface QuizQuestionPublic {
  id: string;
  question: string;
  options: string[];
  topic: string;
}

export interface Mission {
  id: string;
  lessonId: string;
  title: string;
  kind: MissionKind;
  /** XP da missão: 20 (normal) ou 10 (reforço). */
  xp: number;
  reinforcement?: boolean;
  competencies: CompetencyId[];
  description: string;
  /** Passos do checklist (practice). */
  steps?: string[];
  /** Sequência para o player (listen / tocar junto). */
  sequence?: SeqEvent[];
  /** BPM sugerido para a sequência. */
  bpm?: number;
  /** Notas para animar o dedilhado (fingering). */
  fingeringNotes?: { note: string; octave: number }[];
  /** Perguntas (quiz). */
  quiz?: QuizQuestion[];
  /** O que gravar (record). */
  recordPrompt?: string;
  /** Critérios da autoavaliação (record) — cada um vira 1–5 estrelas. */
  recordCriteria?: { id: string; label: string; difficultyKey?: string }[];
  /** Configuração de palmas (clap). clapBeats: um item por tempo do ciclo — true = palma, false = silêncio. */
  clap?: { beatsPerBar: number; bars: number; bpm: number; description: string; clapBeats: boolean[] };
  /** Configuração de sustentação (sustain). */
  sustain?: { note: string; octave: number; beats: number; bpm: number };
}

export interface Lesson {
  id: string;
  world: number;
  number: number; // 1..61 no currículo completo; MVP cobre 1..6
  title: string;
  objective: string;
  source: string; // ex.: "Teal [A]; Michael [A]"
  /** O que acontece na aula presencial (resumo para o aluno e para o professor). */
  inPerson: string;
  /** Pré-requisitos por competência: nº mínimo de missões concluídas naquela competência. */
  prerequisites?: { competency: CompetencyId; minMissions: number }[];
  missions: Mission[];
}

export interface World {
  id: number;
  name: string;
  description: string;
  level: 'iniciante' | 'intermediario' | 'intermediario-avancado';
  lessons: Lesson[];
}

export type LessonLevel = 'bronze' | 'prata' | 'ouro' | null;

export interface Profile {
  id: string;
  email: string;
  name: string;
  role: Role;
  instrument: Instrument | null;
  created_at: string;
}

export interface RecordingRow {
  id: string;
  student_id: string;
  mission_id: string;
  storage_path: string;
  status: 'pending' | 'approved' | 'revision';
  teacher_feedback: string | null;
  self_assessment: { criteria: Record<string, number>; note: string } | null;
  created_at: string;
}

export interface ReferenceAudioRow {
  id: string;
  lesson_id: string | null;
  mission_id: string | null;
  note_label: string | null;
  instrument: Instrument | 'teacher';
  media_type: 'audio' | 'video';
  kind: 'note' | 'exercise' | 'embouchure_demo';
  storage_path: string;
  created_at: string;
}
