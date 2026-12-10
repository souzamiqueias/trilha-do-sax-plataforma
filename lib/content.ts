import type { Competency, Lesson, QuizQuestion, QuizQuestionPublic, World } from './types';

/**
 * Currículo do MVP — Mundos 0 e 1 do Primeiro Ciclo (plano, itens 2.1–2.3).
 * Fonte: plano-de-curso-saxofone.md e roteiro-aula-1-experimental.md.
 * Nada aqui foi inventado: cada exercício deriva das referências do plano
 * (Pozzoli, Bona, Klose, DeVille, Rubank, Teal, Michael Chagas) com as
 * marcas [R]/[A]/[O] do documento. As 61 aulas seguem como referência de
 * currículo — o progresso do aluno é por competências (ver COMPETENCIES).
 */

export const COMPETENCIES: Competency[] = [
  {
    id: 'som_tecnica',
    name: 'Som e técnica',
    description:
      'Embocadura, respiração, dedilhado e som estável.',
  },
  {
    id: 'leitura',
    name: 'Leitura musical',
    description:
      'Identificar as notas, ler figuras e pausas, cantar antes de tocar.',
  },
  {
    id: 'ritmo',
    name: 'Ritmo',
    description:
      'Figuras rítmicas, pausas e solfejo falado.',
  },
  {
    id: 'percepcao',
    name: 'Percepção auditiva',
    description: 'Ouvir a referência e reconhecer as notas.',
  },
  {
    id: 'repertorio',
    name: 'Repertório',
    description: 'Melodias completas, do início ao fim.',
    requires: ['leitura', 'ritmo'],
  },
  {
    id: 'interpretacao',
    name: 'Interpretação',
    description: 'Dinâmica, fraseado e expressão.',
    requires: ['som_tecnica', 'repertorio'],
  },
];

const L1: Lesson = {
  id: 'l1',
  world: 0,
  number: 1,
  title: 'O primeiro som',
  objective:
    'Sair tocando as primeiras notas e com vontade de voltar. A oitava é a meta da aula, não uma obrigação.',
  source: 'Teal [A]; Klose [A]; Michael [A]; Pozzoli I [R]',
  inPerson:
    'Aula presencial de 30 min: acolhimento, conhecer o instrumento, respiração, embocadura, primeiro som na boquilha + tudel, Dó do 3º espaço, descida ao Dó grave, subida (oitava) e mini-melodia.',
  missions: [
    {
      id: 'm1-1',
      lessonId: 'l1',
      title: 'Conhecer o instrumento',
      kind: 'listen',
      xp: 20,
      competencies: ['percepcao'],
      description:
        'Ouça o Dó, a primeira nota: 4 tempos de som e 4 de pausa.',
      sequence: [
        { type: 'note', note: 'Dó', octave: 5, beats: 4 },
        { type: 'rest', beats: 4 },
      ],
      bpm: 60,
    },
    {
      id: 'm1-2',
      lessonId: 'l1',
      title: 'Respiração: inspirar pela boca',
      kind: 'sustain',
      xp: 20,
      competencies: ['som_tecnica'],
      description:
        'Inspire pela boca, pelos cantos, como um bocejo rápido — e sinta as costelas abrirem. Ombros parados.',
      sustain: { note: 'Dó', octave: 5, beats: 4, bpm: 60 },
      steps: [
        'Inspire pela boca, de preferência pelos cantos, como um bocejo rápido',
        'Sinta a parte de baixo do tronco e as costelas expandirem',
        'Ombros relaxados, sem levantar — quem abre é embaixo',
        'Solte o ar devagar, como um fio, não um soco',
        'Repita 3 vezes, depois faça o exercício visual de sustentação abaixo',
      ],
    },
    {
      id: 'm1-3',
      lessonId: 'l1',
      title: 'A descida: Dó até o Dó grave',
      kind: 'fingering',
      xp: 20,
      competencies: ['som_tecnica', 'percepcao'],
      description:
        'Do Dó para o Si é uma troca de dedo, não só acrescentar. Faça no instrumento, 4 tempos por nota.',
      fingeringNotes: [
        { note: 'Dó', octave: 5 },
        { note: 'Si', octave: 4 },
        { note: 'Lá', octave: 4 },
        { note: 'Sol', octave: 4 },
        { note: 'Fá', octave: 4 },
        { note: 'Mi', octave: 4 },
        { note: 'Ré', octave: 4 },
        { note: 'Dó', octave: 4 },
      ],
    },
    {
      id: 'm1-4',
      lessonId: 'l1',
      title: 'Tocar a oitava',
      kind: 'record',
      xp: 20,
      competencies: ['som_tecnica'],
      description:
        'Toque a oitava completa, 4 tempos por nota com 4 de pausa. Grave e avalie com sinceridade.',
      sequence: [
        { type: 'note', note: 'Dó', octave: 4, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Ré', octave: 4, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Mi', octave: 4, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Fá', octave: 4, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Sol', octave: 4, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Lá', octave: 4, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Si', octave: 4, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Dó', octave: 5, beats: 4 },
        { type: 'rest', beats: 4 },
      ],
      bpm: 60,
      recordPrompt: 'Toque a oitava (Dó grave ao Dó médio), 4 tempos por nota, com pausa de 4 tempos entre elas.',
      recordCriteria: [
        { id: 'som-continuo', label: 'O som saiu contínuo, sem falhar?', difficultyKey: 'respiracao' },
        { id: 'do-grave', label: 'O Dó grave saiu?', difficultyKey: 'do-grave' },
        { id: 'troca-do-si', label: 'A troca Dó–Si saiu sem travar?', difficultyKey: 'troca-do-si' },
      ],
    },
    {
      id: 'm1-5',
      lessonId: 'l1',
      title: 'O que você aprendeu na Aula 1',
      kind: 'quiz',
      xp: 20,
      competencies: ['ritmo', 'leitura'],
      description:
        'Quiz — precisa de 70% para passar.',
      quiz: [
        {
          id: 'q1',
          question: 'Quantos tempos vale uma semibreve?',
          options: ['1 tempo', '2 tempos', '4 tempos', '8 tempos'],
          answer: 2,
          topic: 'semibreve',
          explanation: 'A semibreve vale 4 tempos — e a pausa de semibreve também vale 4 tempos.',
        },
        {
          id: 'q2',
          question: 'Como se inspira para tocar saxofone?',
          options: [
            'Pelo nariz, enchendo a barriga',
            'Pela boca, de preferência pelos cantos, com a embocadura preparada',
            'Prendendo o ar e soltando tudo de uma vez',
            'Respirando só pelo nariz',
          ],
          answer: 1,
          topic: 'respiracao',
          explanation:
            'Inspira-se pela boca, pelos cantos, como um bocejo rápido.',
        },
        {
          id: 'q3',
          question: 'Qual é o dedilhado do Dó do 3º espaço (a primeira nota)?',
          options: [
            'Só o indicador da mão esquerda',
            'Só o dedo médio da mão esquerda',
            'Indicador + médio da mão esquerda',
            'Todos os dedos das duas mãos',
          ],
          answer: 1,
          topic: 'dedilhado-do',
          explanation: 'O Dó do 3º espaço é só o dedo médio da mão esquerda.',
        },
        {
          id: 'q4',
          question: 'Um Dó escrito soa como o quê no seu instrumento?',
          options: [
            'Igual nos dois: Dó',
            'Mi♭ no alto e Si♭ no tenor',
            'Si♭ no alto e Mi♭ no tenor',
            'Ré no alto e Sol no tenor',
          ],
          answer: 1,
          topic: 'transposicao',
          explanation:
            'Os dedilhados são iguais, mas o som muda: um Dó escrito soa Mi♭ no sax alto e Si♭ no sax tenor.',
        },
        {
          id: 'q5',
          question: 'Como é o ritmo da mini-melodia da Aula 1?',
          options: [
            '4 compassos, só semibreves',
            'Duas mínimas nos três primeiros compassos e uma semibreve no último',
            'Só semínimas',
            'Colcheias o tempo todo',
          ],
          answer: 1,
          topic: 'mini-melodia',
          explanation:
            'Duas mínimas nos três primeiros compassos e uma semibreve no último — duas semibreves não caberiam no mesmo compasso, pois cada uma já ocupa 4 tempos.',
        },
      ],
    },
    {
      id: 'm1-6',
      lessonId: 'l1',
      title: 'Mini-melodia: a sua primeira música',
      kind: 'record',
      xp: 20,
      competencies: ['repertorio', 'percepcao'],
      description:
        'Ouça a referência, toque junto e grave sozinho. Quatro compassos, quatro notas.',
      sequence: [
        { type: 'note', note: 'Dó', octave: 5, beats: 2 },
        { type: 'note', note: 'Si', octave: 4, beats: 2 },
        { type: 'note', note: 'Lá', octave: 4, beats: 2 },
        { type: 'note', note: 'Sol', octave: 4, beats: 2 },
        { type: 'note', note: 'Lá', octave: 4, beats: 2 },
        { type: 'note', note: 'Si', octave: 4, beats: 2 },
        { type: 'note', note: 'Dó', octave: 5, beats: 4 },
      ],
      bpm: 60,
      recordPrompt: 'Toque a mini-melodia: Dó–Si | Lá–Sol | Lá–Si | Dó (longo).',
      recordCriteria: [
        { id: 'ritmo', label: 'O ritmo saiu (2 tempos por nota, última longa)?', difficultyKey: 'mini-melodia' },
        { id: 'notas', label: 'As notas saíram sem trocar dedo?', difficultyKey: 'troca-do-si' },
      ],
    },
  ],
};

const L2: Lesson = {
  id: 'l2',
  world: 0,
  number: 2,
  title: 'Região média e aguda',
  objective:
    'Revisar a oitava, subir para Ré, Mi e Fá acima do Dó médio (com a chave de oitava) e começar o solfejo falado.',
  source: 'Michael [A]; Pozzoli I [R]',
  inPerson:
    'Aula presencial: revisão das notas da oitava, região média/aguda (mesmo esquema: 4 tempos tocados, 4 de pausa) e solfejo falado com palmas.',
  prerequisites: [{ competency: 'ritmo', minMissions: 1 }],
  missions: [
    {
      id: 'm2-1',
      lessonId: 'l2',
      title: 'Palmas: semibreve e pausa',
      kind: 'clap',
      xp: 20,
      competencies: ['ritmo'],
      description:
        'Palmas com o metrônomo: 4 tempos de som, 4 de silêncio.',
      clap: {
        beatsPerBar: 4,
        bars: 2,
        bpm: 60,
        description: 'Palmas nos 4 primeiros tempos; silêncio nos 4 seguintes.',
        clapBeats: [true, true, true, true, false, false, false, false],
      },
    },
    {
      id: 'm2-2',
      lessonId: 'l2',
      title: 'Notas agudas: Ré, Mi e Fá',
      kind: 'listen',
      xp: 20,
      competencies: ['percepcao', 'som_tecnica'],
      description:
        'Ré, Mi e Fá agudos com a chave de oitava. Ouça a referência.',
      sequence: [
        { type: 'note', note: 'Ré', octave: 5, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Mi', octave: 5, beats: 4 },
        { type: 'rest', beats: 4 },
        { type: 'note', note: 'Fá', octave: 5, beats: 4 },
        { type: 'rest', beats: 4 },
      ],
      bpm: 60,
    },
    {
      id: 'm2-3',
      lessonId: 'l2',
      title: 'Oitava + agudas',
      kind: 'record',
      xp: 20,
      competencies: ['som_tecnica'],
      description:
        'Toque a oitava e suba para Ré, Mi e Fá. Grave e avalie. Se as agudas não saírem, volte ao Dó e suba mais devagar.',
      recordPrompt: 'Toque a oitava (Dó grave ao Dó médio) e depois Ré, Mi e Fá agudos, 4 tempos cada.',
      recordCriteria: [
        { id: 'som-estavel', label: 'Som estável por 4 tempos nas notas da oitava?', difficultyKey: 'oitava' },
        { id: 'agudas', label: 'As 3 notas agudas saíram?', difficultyKey: 'oitava' },
      ],
    },
    {
      id: 'm2-4',
      lessonId: 'l2',
      title: 'Quiz: semibreve e chave de oitava',
      kind: 'quiz',
      xp: 20,
      competencies: ['leitura', 'ritmo'],
      description: 'Quiz — precisa de 70% para passar.',
      quiz: [
        {
          id: 'q1',
          question: 'A pausa de semibreve vale quantos tempos?',
          options: ['1 tempo', '2 tempos', '4 tempos', 'Não vale nada'],
          answer: 2,
          topic: 'semibreve',
          explanation: 'A pausa de semibreve vale 4 tempos — o mesmo que a semibreve.',
        },
        {
          id: 'q2',
          question: 'O que a chave de oitava faz?',
          options: [
            'Deixa o som mais alto',
            'Muda a nota para a oitava acima (notas agudas)',
            'Afina o instrumento',
            'Serve só para o Dó grave',
          ],
          answer: 1,
          topic: 'oitava',
          explanation: 'A chave de oitava (polegar esquerdo) leva a nota para a oitava acima — é ela que produz Ré, Mi e Fá agudos.',
        },
        {
          id: 'q3',
          question: 'No solfejo falado, o que se faz antes de tocar o ritmo?',
          options: [
            'Toca direto no instrumento',
            'Fala o ritmo em voz alta, batendo o pulso',
            'Decora a partitura',
            'Canta a melodia',
          ],
          answer: 1,
          topic: 'semibreve',
          explanation: 'Todo ritmo novo é primeiro falado e só depois tocado.',
        },
      ],
    },
  ],
};

const L3: Lesson = {
  id: 'l3',
  world: 1,
  number: 3,
  title: 'Semínima e pausa de semínima',
  objective: 'Ler e tocar em semínimas: falar o ritmo antes de tocar e tocar as notas conhecidas em 1 tempo cada.',
  source: 'Pozzoli I [R]; Klose/Michael [A]; original [O]',
  inPerson:
    'Aula presencial: solfejo falado com semínimas, notas conhecidas em semínimas e a primeira frase de 4 compassos.',
  prerequisites: [{ competency: 'som_tecnica', minMissions: 2 }],
  missions: [
    {
      id: 'm3-1',
      lessonId: 'l3',
      title: 'Falar o ritmo: "tá" a cada tempo',
      kind: 'clap',
      xp: 20,
      competencies: ['ritmo'],
      description:
        'Com o metrônomo, fale "tá" em cada tempo e bata palmas junto. A semínima vale 1 tempo.',
      clap: {
        beatsPerBar: 4,
        bars: 2,
        bpm: 60,
        description: 'Um "tá" e uma palma por tempo.',
        clapBeats: [true, true, true, true, true, true, true, true],
      },
    },
    {
      id: 'm3-2',
      lessonId: 'l3',
      title: 'Frase de 4 compassos em semínimas',
      kind: 'listen',
      xp: 20,
      competencies: ['leitura', 'percepcao'],
      description:
        'Ouça a frase e toque junto: 4 compassos, uma nota por tempo.',
      sequence: [
        { type: 'note', note: 'Dó', octave: 5, beats: 1 },
        { type: 'note', note: 'Ré', octave: 5, beats: 1 },
        { type: 'note', note: 'Mi', octave: 5, beats: 1 },
        { type: 'note', note: 'Fá', octave: 5, beats: 1 },
        { type: 'note', note: 'Sol', octave: 4, beats: 1 },
        { type: 'note', note: 'Lá', octave: 4, beats: 1 },
        { type: 'note', note: 'Si', octave: 4, beats: 1 },
        { type: 'note', note: 'Dó', octave: 5, beats: 1 },
        { type: 'note', note: 'Si', octave: 4, beats: 1 },
        { type: 'note', note: 'Lá', octave: 4, beats: 1 },
        { type: 'note', note: 'Sol', octave: 4, beats: 1 },
        { type: 'note', note: 'Fá', octave: 4, beats: 1 },
        { type: 'note', note: 'Mi', octave: 4, beats: 1 },
        { type: 'note', note: 'Ré', octave: 4, beats: 1 },
        { type: 'note', note: 'Dó', octave: 4, beats: 2 },
        { type: 'rest', beats: 2 },
      ],
      bpm: 60,
    },
    {
      id: 'm3-3',
      lessonId: 'l3',
      title: 'Quiz: semínima',
      kind: 'quiz',
      xp: 20,
      competencies: ['ritmo', 'leitura'],
      description: 'Quiz — precisa de 70% para passar.',
      quiz: [
        {
          id: 'q1',
          question: 'Quantos tempos vale uma semínima?',
          options: ['4 tempos', '2 tempos', '1 tempo', 'Meio tempo'],
          answer: 2,
          topic: 'seminima',
          explanation: 'A semínima vale 1 tempo.',
        },
        {
          id: 'q2',
          question: 'Quantas semínimas cabem em um compasso 4/4?',
          options: ['2', '3', '4', '8'],
          answer: 2,
          topic: 'seminima',
          explanation: 'O compasso 4/4 tem 4 tempos — cabem 4 semínimas.',
        },
        {
          id: 'q3',
          question: 'A pausa de semínima vale quantos tempos?',
          options: ['4 tempos', '2 tempos', '1 tempo', 'Meio tempo'],
          answer: 2,
          topic: 'seminima',
          explanation: 'A pausa de semínima vale 1 tempo — um tempo de silêncio.',
        },
      ],
    },
    {
      id: 'm3-4',
      lessonId: 'l3',
      title: 'Tocar a frase em semínimas',
      kind: 'record',
      xp: 20,
      competencies: ['som_tecnica', 'ritmo'],
      description:
        'Toque a frase de 4 compassos. Grave e avalie o ritmo.',
      sequence: [
        { type: 'note', note: 'Dó', octave: 5, beats: 1 },
        { type: 'note', note: 'Ré', octave: 5, beats: 1 },
        { type: 'note', note: 'Mi', octave: 5, beats: 1 },
        { type: 'note', note: 'Fá', octave: 5, beats: 1 },
        { type: 'note', note: 'Sol', octave: 4, beats: 1 },
        { type: 'note', note: 'Lá', octave: 4, beats: 1 },
        { type: 'note', note: 'Si', octave: 4, beats: 1 },
        { type: 'note', note: 'Dó', octave: 5, beats: 1 },
        { type: 'note', note: 'Si', octave: 4, beats: 1 },
        { type: 'note', note: 'Lá', octave: 4, beats: 1 },
        { type: 'note', note: 'Sol', octave: 4, beats: 1 },
        { type: 'note', note: 'Fá', octave: 4, beats: 1 },
        { type: 'note', note: 'Mi', octave: 4, beats: 1 },
        { type: 'note', note: 'Ré', octave: 4, beats: 1 },
        { type: 'note', note: 'Dó', octave: 4, beats: 2 },
        { type: 'rest', beats: 2 },
      ],
      bpm: 60,
      recordPrompt: 'Toque a frase de 4 compassos em semínimas, do início ao fim.',
      recordCriteria: [
        { id: 'ritmo', label: 'O ritmo saiu no tempo (1 nota por tempo)?', difficultyKey: 'seminima' },
        { id: 'som', label: 'O som saiu limpo, sem falhar?', difficultyKey: 'respiracao' },
      ],
    },
    {
      id: 'm3-r',
      lessonId: 'l3',
      title: 'Reforço: semibreve + semínima',
      kind: 'practice',
      xp: 10,
      reinforcement: true,
      competencies: ['ritmo'],
      description:
        'Reforço: volte às aulas 1–3 e marque o que praticou.',
      steps: [
        'Tocar a oitava com pausas de semibreve (4 tempos)',
        'Falar o ritmo da frase da Aula 3 antes de tocar',
        'Tocar a frase em semínimas 2 vezes',
        'Tocar a mini-melodia 1 vez',
      ],
    },
  ],
};

const L4: Lesson = {
  id: 'l4',
  world: 1,
  number: 4,
  title: 'Escala de Dó maior',
  objective: 'Tocar a escala completa de Dó maior (1 oitava) em semibreves e depois em mínimas, cantando antes.',
  source: 'Klose [A]; Bona [A]',
  inPerson:
    'Aula presencial: escala de Dó maior completa, cantada antes de tocada (Bona, graus conjuntos).',
  prerequisites: [{ competency: 'ritmo', minMissions: 2 }],
  missions: [
    {
      id: 'm4-1',
      lessonId: 'l4',
      title: 'Ouvir a escala de Dó maior',
      kind: 'listen',
      xp: 20,
      competencies: ['percepcao', 'leitura'],
      description:
        'Ouça a escala subindo e descendo em mínimas. São 8 notas.',
      sequence: [
        { type: 'note', note: 'Dó', octave: 4, beats: 2 },
        { type: 'note', note: 'Ré', octave: 4, beats: 2 },
        { type: 'note', note: 'Mi', octave: 4, beats: 2 },
        { type: 'note', note: 'Fá', octave: 4, beats: 2 },
        { type: 'note', note: 'Sol', octave: 4, beats: 2 },
        { type: 'note', note: 'Lá', octave: 4, beats: 2 },
        { type: 'note', note: 'Si', octave: 4, beats: 2 },
        { type: 'note', note: 'Dó', octave: 5, beats: 2 },
        { type: 'note', note: 'Si', octave: 4, beats: 2 },
        { type: 'note', note: 'Lá', octave: 4, beats: 2 },
        { type: 'note', note: 'Sol', octave: 4, beats: 2 },
        { type: 'note', note: 'Fá', octave: 4, beats: 2 },
        { type: 'note', note: 'Mi', octave: 4, beats: 2 },
        { type: 'note', note: 'Ré', octave: 4, beats: 2 },
        { type: 'note', note: 'Dó', octave: 4, beats: 4 },
      ],
      bpm: 60,
    },
    {
      id: 'm4-2',
      lessonId: 'l4',
      title: 'Cantar a escala antes de tocar',
      kind: 'practice',
      xp: 20,
      competencies: ['percepcao'],
      description:
        'Cante a escala com o nome das notas antes de tocar.',
      steps: [
        'Cantar a escala de Dó maior com o nome das notas, devagar',
        'Cantar de novo, agora batendo o pulso com o pé',
        'Tocar a escala em semibreves (4 tempos por nota)',
        'Tocar a escala em mínimas (2 tempos por nota)',
      ],
    },
    {
      id: 'm4-3',
      lessonId: 'l4',
      title: 'Tocar a escala',
      kind: 'record',
      xp: 20,
      competencies: ['som_tecnica'],
      description:
        'Toque a escala completa. Grave e avalie.',
      recordPrompt: 'Toque a escala de Dó maior (1 oitava) subindo e descendo, primeiro em semibreves, depois em mínimas.',
      recordCriteria: [
        { id: 'som-limpo', label: 'O som saiu limpo, sem falhar?', difficultyKey: 'respiracao' },
        { id: 'escala-sem-erro', label: 'A escala saiu sem trocar nota?', difficultyKey: 'escala-do' },
      ],
    },
    {
      id: 'm4-4',
      lessonId: 'l4',
      title: 'Quiz: escala de Dó maior',
      kind: 'quiz',
      xp: 20,
      competencies: ['leitura'],
      description: 'Quiz — precisa de 70% para passar.',
      quiz: [
        {
          id: 'q1',
          question: 'Quantas notas tem a escala de Dó maior (1 oitava)?',
          options: ['5 notas', '7 notas', '8 notas', '12 notas'],
          answer: 2,
          topic: 'escala-do',
          explanation: 'A escala tem 8 notas: Dó–Ré–Mi–Fá–Sol–Lá–Si–Dó.',
        },
        {
          id: 'q2',
          question: 'A escala de Dó maior tem sustenidos ou bemóis?',
          options: [
            'Tem 1 sustenido',
            'Tem 1 bemol',
            'Não tem nenhum acidente',
            'Tem 2 sustenidos',
          ],
          answer: 2,
          topic: 'escala-do',
          explanation: 'Dó maior não tem acidentes — são só as notas naturais.',
        },
        {
          id: 'q3',
          question: 'Por que cantar a escala antes de tocar?',
          options: [
            'Para aquecer a voz',
            'Para internalizar os intervalos e construir ouvido relativo (Bona)',
            'Porque a aula pede',
            'Para tocar mais rápido',
          ],
          answer: 1,
          topic: 'escala-do',
          explanation:
            'Cantar antes de tocar constrói ouvido e leitura.',
        },
      ],
    },
  ],
};

const L5: Lesson = {
  id: 'l5',
  world: 1,
  number: 5,
  title: 'Mínima e pausa de mínima',
  objective: 'Entender a mínima (2 tempos) e a pausa de mínima — a pausa como "respirar no lugar certo".',
  source: 'Pozzoli I [R]; original [O]',
  inPerson:
    'Aula presencial: mínima e pausa de mínima, melodia de 8 compassos com mínimas e semínimas.',
  prerequisites: [{ competency: 'leitura', minMissions: 2 }],
  missions: [
    {
      id: 'm5-1',
      lessonId: 'l5',
      title: 'Melodia de 8 compassos',
      kind: 'listen',
      xp: 20,
      competencies: ['leitura', 'percepcao'],
      description:
        'Ouça a melodia de 8 compassos com mínimas e semínimas. Repare onde a nota dura 2 tempos (mínima) e onde dura 1 (semínima).',
      sequence: [
        { type: 'note', note: 'Dó', octave: 5, beats: 2 },
        { type: 'note', note: 'Ré', octave: 5, beats: 2 },
        { type: 'note', note: 'Mi', octave: 5, beats: 2 },
        { type: 'note', note: 'Fá', octave: 5, beats: 2 },
        { type: 'note', note: 'Sol', octave: 4, beats: 2 },
        { type: 'note', note: 'Fá', octave: 4, beats: 2 },
        { type: 'note', note: 'Mi', octave: 4, beats: 2 },
        { type: 'note', note: 'Ré', octave: 4, beats: 2 },
        { type: 'note', note: 'Mi', octave: 4, beats: 2 },
        { type: 'note', note: 'Fá', octave: 4, beats: 2 },
        { type: 'note', note: 'Sol', octave: 4, beats: 2 },
        { type: 'note', note: 'Lá', octave: 4, beats: 2 },
        { type: 'note', note: 'Sol', octave: 4, beats: 2 },
        { type: 'note', note: 'Fá', octave: 4, beats: 2 },
        { type: 'note', note: 'Mi', octave: 4, beats: 4 },
      ],
      bpm: 60,
    },
    {
      id: 'm5-2',
      lessonId: 'l5',
      title: 'Palmas: pausa de mínima',
      kind: 'clap',
      xp: 20,
      competencies: ['ritmo'],
      description:
        'Palmas 2 tempos, silêncio 2 tempos.',
      clap: {
        beatsPerBar: 4,
        bars: 2,
        bpm: 60,
        description: 'Palmas nos tempos 1–2; silêncio nos 3–4.',
        clapBeats: [true, true, false, false, true, true, false, false],
      },
    },
    {
      id: 'm5-3',
      lessonId: 'l5',
      title: 'Tocar a melodia 3 vezes',
      kind: 'record',
      xp: 20,
      competencies: ['som_tecnica', 'ritmo'],
      description:
        'Toque a melodia 3 vezes. Grave a última e avalie.',
      recordPrompt: 'Toque a melodia de 8 compassos (mínimas e semínimas) 3 vezes; grave a última.',
      recordCriteria: [
        { id: 'ritmo', label: 'As mínimas duraram 2 tempos e as semínimas 1?', difficultyKey: 'minima' },
        { id: 'sem-erro', label: 'Saiu sem erro 3 vezes?', difficultyKey: 'minima' },
      ],
    },
    {
      id: 'm5-4',
      lessonId: 'l5',
      title: 'Quiz: mínima',
      kind: 'quiz',
      xp: 20,
      competencies: ['ritmo', 'leitura'],
      description: 'Quiz — precisa de 70% para passar.',
      quiz: [
        {
          id: 'q1',
          question: 'Quantos tempos vale uma mínima?',
          options: ['1 tempo', '2 tempos', '4 tempos', 'Meio tempo'],
          answer: 1,
          topic: 'minima',
          explanation: 'A mínima vale 2 tempos.',
        },
        {
          id: 'q2',
          question: 'A pausa de mínima serve para quê?',
          options: [
            'Para parar de tocar',
            'É o lugar de respirar no lugar certo — 2 tempos de silêncio',
            'Para afinar o instrumento',
            'Não serve para nada',
          ],
          answer: 1,
          topic: 'minima',
          explanation: 'A pausa de mínima é o lugar de respirar: 2 tempos de silêncio no lugar certo.',
        },
        {
          id: 'q3',
          question: 'Quantas mínimas cabem em um compasso 4/4?',
          options: ['1', '2', '4', '8'],
          answer: 1,
          topic: 'minima',
          explanation: 'O compasso 4/4 tem 4 tempos — cabem 2 mínimas.',
        },
      ],
    },
  ],
};

const L6: Lesson = {
  id: 'l6',
  world: 1,
  number: 6,
  title: 'Revisão e check',
  objective:
    'Juntar tudo do Mundo 1: escala de Dó maior + leitura de 8 compassos.',
  source: 'Pozzoli I [R]; Klose [A]; Bona [A]',
  inPerson:
    'Aula presencial de revisão: escala de Dó maior e leitura de 8 compassos. O professor valida o domínio (Ouro) na aula.',
  prerequisites: [
    { competency: 'ritmo', minMissions: 3 },
    { competency: 'leitura', minMissions: 2 },
  ],
  missions: [
    {
      id: 'm6-1',
      lessonId: 'l6',
      title: 'Check: escala + leitura',
      kind: 'record',
      xp: 20,
      competencies: ['som_tecnica', 'leitura'],
      description:
        'Check do Mundo 1: escala sem erro + leitura de 8 compassos. Grave para o professor.',
      recordPrompt: 'Toque a escala de Dó maior (sem erro) e depois leia e toque 8 compassos com semínimas, mínimas e pausas.',
      recordCriteria: [
        { id: 'escala', label: 'A escala saiu sem erro?', difficultyKey: 'escala-do' },
        { id: 'leitura', label: 'A leitura de 8 compassos saiu sem erro?', difficultyKey: 'seminima' },
      ],
    },
    {
      id: 'm6-2',
      lessonId: 'l6',
      title: 'Quiz: revisão do Mundo 1',
      kind: 'quiz',
      xp: 20,
      competencies: ['ritmo', 'leitura'],
      description:
        'Quiz — precisa de 70% para passar.',
      quiz: [
        {
          id: 'q1',
          question: 'Qual é a ordem das figuras, da mais longa para a mais curta?',
          options: [
            'Semínima, mínima, semibreve',
            'Semibreve, mínima, semínima',
            'Mínima, semibreve, semínima',
            'Semibreve, semínima, mínima',
          ],
          answer: 1,
          topic: 'semibreve',
          explanation: 'Semibreve (4 tempos) → mínima (2 tempos) → semínima (1 tempo).',
        },
        {
          id: 'q2',
          question: 'O que é preciso para avançar para o Módulo 2?',
          options: [
            'Passar 2 meses de curso',
            'Ler e tocar 8 compassos sem erro 2 vezes + escala de Dó maior sem erro',
            'Comprar um saxofone novo',
            'Tocar a oitava uma vez',
          ],
          answer: 1,
          topic: 'seminima',
          explanation:
            'O avanço é por domínio: 8 compassos sem erro 2 vezes + escala sem erro.',
        },
        {
          id: 'q3',
          question: 'Antes de tocar um ritmo novo, o que se faz?',
          options: [
            'Toca direto, devagar',
            'Fala o ritmo em voz alta (solfejo falado) antes de tocar',
            'Decora os dedos',
            'Ouve a referência uma vez só',
          ],
          answer: 1,
          topic: 'seminima',
          explanation: 'Todo ritmo novo é primeiro falado e só depois tocado (Pozzoli).',
        },
      ],
    },
    {
      id: 'm6-r',
      lessonId: 'l6',
      title: 'Reforço: revisão espaçada',
      kind: 'practice',
      xp: 10,
      reinforcement: true,
      competencies: ['ritmo', 'leitura'],
      description:
        'Reforço: revise os Mundos 0 e 1 antes de seguir.',
      steps: [
        'Tocar a oitava com pausas (4 tempos)',
        'Tocar a escala de Dó maior 2 vezes',
        'Tocar a mini-melodia 1 vez',
        'Tocar a melodia de 8 compassos da Aula 5, 1 vez',
      ],
    },
  ],
};

export const WORLDS: World[] = [
  {
    id: 0,
    name: 'Mundo 0 — O primeiro som',
    description:
      'Montagem, postura, respiração, embocadura, Dó do 3º espaço, oitava e mini-melodia.',
    level: 'iniciante',
    lessons: [L1, L2],
  },
  {
    id: 1,
    name: 'Mundo 1 — Leitura rítmica e escala de Dó maior',
    description:
      'Leitura rítmica com as notas conhecidas, semínima, mínima e a escala de Dó maior.',
    level: 'iniciante',
    lessons: [L3, L4, L5, L6],
  },
];

export const ALL_LESSONS: Lesson[] = WORLDS.flatMap((w) => w.lessons);
export const ALL_MISSIONS = ALL_LESSONS.flatMap((l) => l.missions);

export function getLesson(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getMission(id: string) {
  for (const lesson of ALL_LESSONS) {
    const mission = lesson.missions.find((m) => m.id === id);
    if (mission) return { mission, lesson };
  }
  return undefined;
}

/**
 * Versão pública do quiz: tira o gabarito e a explicação antes de enviar
 * ao navegador. O servidor corrige as respostas depois do envio e devolve
 * a correção por pergunta (ver submitQuiz em lib/actions.ts).
 */
export function publicQuizQuestions(questions?: QuizQuestion[]): QuizQuestionPublic[] {
  return (questions ?? []).map(({ id, question, options, topic }) => ({
    id,
    question,
    options,
    topic,
  }));
}

/** As 61 aulas do Primeiro Ciclo seguem como referência de currículo. */
export const CURRICULUM_REFERENCE = {
  totalLessons: 61,
  totalWorlds: 15,
  mvpLessons: 6,
  note: 'O MVP cobre os Mundos 0 e 1 (Aulas 1–6). As demais aulas entram conforme o curso avança — a estrutura já prevê os 15 mundos.',
};
