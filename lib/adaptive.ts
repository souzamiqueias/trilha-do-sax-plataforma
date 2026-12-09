/**
 * Sistema adaptativo por regras (sem IA paga).
 *
 * Quando o aluno encontra a mesma dificuldade repetidas vezes — autoavaliação
 * marcando "travei" num critério, ou erros repetidos num tópico de quiz — o
 * sistema registra a dificuldade e, a partir da 2ª ocorrência, sugere
 * 3 exercícios progressivos de desafio:
 *   1. mais fácil / mais devagar (reduzir a dificuldade),
 *   2. igual, com apoio (metrônomo mais lento, referência junto),
 *   3. desafio (tempo normal, sem apoio).
 *
 * As sugestões aparecem na tela inicial do aluno e no painel do professor.
 */

export interface AdaptiveExercise {
  title: string;
  description: string;
  bpm?: number;
}

export interface DifficultyRule {
  key: string;
  label: string;
  /** A partir de quantas ocorrências a sugestão aparece. */
  threshold: number;
  exercises: [AdaptiveExercise, AdaptiveExercise, AdaptiveExercise];
}

export const DIFFICULTY_RULES: Record<string, DifficultyRule> = {
  'troca-do-si': {
    key: 'troca-do-si',
    label: 'Troca Dó–Si (é uma troca de dedo, não um acréscimo)',
    threshold: 2,
    exercises: [
      {
        title: 'Troca devagar, sem som',
        description:
          'Sem soprar: troque Dó (médio) → Si (indicador) 10 vezes, bem devagar, só sentindo os dedos. Depois com som, 1 nota por vez, 4 tempos cada.',
        bpm: 40,
      },
      {
        title: 'Troca com metrônomo lento',
        description:
          'Dó (4 tempos) → Si (4 tempos), com o metrônomo a 50 bpm. Repita 5 vezes sem errar a troca.',
        bpm: 50,
      },
      {
        title: 'Desafio: descida completa',
        description:
          'Desça Dó–Si–Lá–Sol–Fá–Mi–Ré–Dó grave a 60 bpm, sem parar. Se travar na troca, volte um passo.',
        bpm: 60,
      },
    ],
  },
  'do-grave': {
    key: 'do-grave',
    label: 'Dó grave não sai ou falha',
    threshold: 2,
    exercises: [
      {
        title: 'Ar lento, sem pressa',
        description:
          'Sopre devagar e cheio, mandíbula relaxada, como um suspiro longo. O grave quer ar lento, não força.',
        bpm: 40,
      },
      {
        title: 'Dó médio → Dó grave',
        description:
          'Toque o Dó médio (4 tempos), desça até o Dó grave (4 tempos) a 50 bpm. Repita 5 vezes.',
        bpm: 50,
      },
      {
        title: 'Desafio: oitava completa',
        description: 'Toque a oitava inteira (Dó grave ao Dó médio) a 60 bpm, com pausas de 4 tempos.',
        bpm: 60,
      },
    ],
  },
  respiracao: {
    key: 'respiracao',
    label: 'Respiração (ombros subindo ou ar curto)',
    threshold: 2,
    exercises: [
      {
        title: 'Respirar sem o instrumento',
        description:
          'Mão na parte de baixo do tronco, nas costelas. Inspire pela boca, de preferência pelos cantos, como um bocejo rápido — ombros parados, quem abre é embaixo. Solte o ar devagar, como se soprasse uma vela sem apagar. 3 vezes.',
      },
      {
        title: 'Sopro longo na boquilha',
        description: 'Só com boquilha + tudel: som contínuo por 3 segundos, 3 vezes. O ar é um fio, não um soco.',
      },
      {
        title: 'Desafio: nota longa de 4 tempos',
        description: 'Segure o Dó por 4 tempos com ar contínuo, sem deixar o som falhar. Use o exercício visual de sustentação.',
        bpm: 60,
      },
    ],
  },
  embocadura: {
    key: 'embocadura',
    label: 'Embocadura (guincho, som cortando ou bochechas inchando)',
    threshold: 2,
    exercises: [
      {
        title: 'Rever o vídeo de embocadura',
        description:
          'Assista ao vídeo demonstrativo de embocadura do professor (abaixo, na lição). Dentes de cima apoiados, lábio de baixo dobrado levemente — como dizer "tu", sem morder.',
      },
      {
        title: 'Som longo na boquilha',
        description: 'Boquilha + tudel, som estável por 3 segundos, 5 vezes. Se guinchar, tire um pouco a boquilha e relaxe a mandíbula.',
      },
      {
        title: 'Desafio: Dó estável',
        description: 'Dó do 3º espaço por 4 tempos, som limpo, 5 vezes seguidas sem guincho.',
        bpm: 60,
      },
    ],
  },
  semibreve: {
    key: 'semibreve',
    label: 'Semibreve e pausa de semibreve (4 tempos)',
    threshold: 2,
    exercises: [
      {
        title: 'Palmas: 4 tempos tocados, 4 de pausa',
        description: 'Com o metrônomo a 50 bpm, bata palmas 4 tempos e fique em silêncio 4 tempos. Repita 4 vezes.',
        bpm: 50,
      },
      {
        title: 'Falar o ritmo antes de tocar',
        description: 'Fale "tá — — —" (4 tempos) e fique em silêncio 4 tempos, com o metrônomo a 60 bpm.',
        bpm: 60,
      },
      {
        title: 'Desafio: tocar com pausas',
        description: 'Toque o Dó 4 tempos + pausa 4 tempos, a 60 bpm, sem cortar a pausa.',
        bpm: 60,
      },
    ],
  },
  minima: {
    key: 'minima',
    label: 'Mínima e pausa de mínima (2 tempos)',
    threshold: 2,
    exercises: [
      {
        title: 'Palmas: mínima = 2 tempos',
        description: 'Com o metrônomo a 50 bpm, bata palmas 2 tempos e descanse 2 tempos. A pausa é "respirar no lugar certo".',
        bpm: 50,
      },
      {
        title: 'Melodia lenta',
        description: 'Toque a melodia da Aula 5 a 50 bpm, contando 2 tempos por mínima.',
        bpm: 50,
      },
      {
        title: 'Desafio: melodia a 60 bpm',
        description: 'Toque a melodia de 8 compassos a 60 bpm, sem erro, 2 vezes seguidas.',
        bpm: 60,
      },
    ],
  },
  seminima: {
    key: 'seminima',
    label: 'Semínima (1 tempo)',
    threshold: 2,
    exercises: [
      {
        title: 'Palmas: 1 tempo por nota',
        description: 'Com o metrônomo a 50 bpm, bata 1 palma por tempo, 8 tempos seguidos.',
        bpm: 50,
      },
      {
        title: 'Falar "tá" a cada tempo',
        description: 'Fale "tá" em cada tempo do metrônomo a 60 bpm, depois toque as notas conhecidas em semínimas.',
        bpm: 60,
      },
      {
        title: 'Desafio: frase em semínimas',
        description: 'Toque a frase de 4 compassos da Aula 3 em semínimas, a 60 bpm, sem erro.',
        bpm: 60,
      },
    ],
  },
  'escala-do': {
    key: 'escala-do',
    label: 'Escala de Dó maior',
    threshold: 2,
    exercises: [
      {
        title: 'Cantar a escala antes',
        description: 'Cante a escala de Dó maior (Dó–Ré–Mi–Fá–Sol–Lá–Si–Dó) antes de tocar. Graus conjuntos, sem saltos.',
      },
      {
        title: 'Escala em semibreves',
        description: 'Toque a escala devagar, 1 nota por 4 tempos, som limpo, a 50 bpm.',
        bpm: 50,
      },
      {
        title: 'Desafio: escala em mínimas',
        description: 'Toque a escala completa em mínimas, a 60 bpm, sem erro, 2 vezes seguidas.',
        bpm: 60,
      },
    ],
  },
  'mini-melodia': {
    key: 'mini-melodia',
    label: 'Mini-melodia (primeira música)',
    threshold: 2,
    exercises: [
      {
        title: 'Ouvir e cantar',
        description: 'Ouça a referência da mini-melodia e cante as notas (Dó–Si | Lá–Sol | Lá–Si | Dó) antes de tocar.',
      },
      {
        title: 'Tocar junto, devagar',
        description: 'Toque junto com a referência a 50 bpm, 1 compasso por vez.',
        bpm: 50,
      },
      {
        title: 'Desafio: sozinha, a 60 bpm',
        description: 'Toque a mini-melodia sozinha, do início ao fim, a 60 bpm. Se travar, volte um compasso — nunca recomece do zero como castigo.',
        bpm: 60,
      },
    ],
  },
  oitava: {
    key: 'oitava',
    label: 'Oitava completa (Dó grave ao Dó médio)',
    threshold: 2,
    exercises: [
      {
        title: 'Metade da oitava',
        description: 'Toque só do Dó grave ao Sol (4 tempos cada), a 50 bpm. A oitava é uma meta, não uma obrigação — vale cada nota com som estável.',
        bpm: 50,
      },
      {
        title: 'Oitava com pausas',
        description: 'Suba do Dó grave ao Dó médio, 4 tempos tocados e 4 de pausa, a 50 bpm.',
        bpm: 50,
      },
      {
        title: 'Desafio: oitava a 60 bpm',
        description: 'Oitava completa a 60 bpm, com som estável em todas as notas.',
        bpm: 60,
      },
    ],
  },
};

/** Regra genérica para tópicos sem regra própria. */
export function genericRule(key: string, label: string): DifficultyRule {
  return {
    key,
    label,
    threshold: 2,
    exercises: [
      {
        title: 'Rever devagar',
        description: `Volte ao conteúdo de "${label}" e pratique devagar, 1 passo por vez, sem pressa.`,
        bpm: 50,
      },
      {
        title: 'Praticar com apoio',
        description: `Refaça o exercício com o metrônomo a 50 bpm e a referência junto.`,
        bpm: 50,
      },
      {
        title: 'Desafio',
        description: `Refaça o exercício a 60 bpm, sem apoio. Se travar, volte um passo.`,
        bpm: 60,
      },
    ],
  };
}
