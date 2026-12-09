import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getStudentState } from '@/lib/progress';
import FreePracticeForm from '@/components/FreePracticeForm';
import { Card, SectionTitle } from '@/components/ui';

export default async function PraticaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const state = await getStudentState(supabase, user.id);
  if (!state) redirect('/login');

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold">Prática livre</h1>
        <p className="text-stone-600">
          Os exercícios que você repete em casa: notas longas, oitava, escalas, melodia. Registre o que
          praticou e por quanto tempo — vale 10 XP por dia.
        </p>
      </div>
      <Card>
        <SectionTitle>🎯 Sugestão de rotina (5–10 min)</SectionTitle>
        <ul className="list-disc pl-5 text-sm text-stone-700">
          <li>Som longo na boquilha: 3 vezes, som contínuo por 3 segundos</li>
          <li>Oitava (Dó grave ao Dó médio, com pausas) + mini-melodia, 2 vezes</li>
          <li>Escala do dia, 5 vezes, devagar, som limpo</li>
        </ul>
      </Card>
      <FreePracticeForm
        instrument={state.profile.instrument ?? 'alto'}
        minutesToday={state.minutesToday}
        xpToday={state.xpToday}
      />
    </div>
  );
}
