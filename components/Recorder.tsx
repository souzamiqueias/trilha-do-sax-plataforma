'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { saveConsent, submitRecording } from '@/lib/actions';

/**
 * Gravação com autoavaliação.
 * - Aviso de consentimento: a gravação é ouvida pelo professor.
 * - A captura do microfone é encerrada automaticamente ao sair da tela
 *   (cleanup do useEffect) e ao parar a gravação.
 * - O app NÃO avalia afinação ou ritmo: a avaliação é a autoavaliação do
 *   aluno + a validação do professor.
 */
export default function Recorder({
  missionId,
  studentId,
  criteria,
  hasConsent,
  onSubmitted,
}: {
  missionId: string;
  studentId: string;
  criteria: { id: string; label: string; difficultyKey?: string }[];
  hasConsent: boolean;
  onSubmitted?: () => void;
}) {
  const [consent, setConsent] = useState(hasConsent);
  const [consentChecked, setConsentChecked] = useState(false);
  const [recording, setRecording] = useState(false);
  const [limitReached, setLimitReached] = useState(false);
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const [stars, setStars] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const bytesRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const stopCapture = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        /* já parado */
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
  };

  // Segurança: sair da tela encerra a captura do microfone automaticamente.
  useEffect(() => {
    return () => {
      stopCapture();
    };
  }, []);

  const startRecording = async () => {
    setError('');
    setLimitReached(false);
    // Se o trecho anterior estava tocando, pausa para não tocar por cima
    // da nova gravação.
    if (audioRef.current) {
      audioRef.current.pause();
    }
    // Declarado fora do try para o catch conseguir interromper o stream
    // se a criação do MediaRecorder falhar depois do microfone concedido.
    let stream: MediaStream | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('mic-indisponivel');
      }
      // O pedido de microfone pode ficar pendente para sempre num navegador
      // sem microfone (sem erro e sem pedido de permissão) — o botão
      // pareceria morto. O timeout garante uma mensagem ao aluno.
      // Atenção: Promise.race NÃO cancela o getUserMedia. Se o tempo
      // estourar e a aluna autorizar depois, o stream chegaria órfão e o
      // microfone ficaria ligado sem ela perceber. Por isso: (1) se o
      // timeout vencer, marcamos timedOut e qualquer stream que chegar
      // atrasado é interrompido na hora; (2) se a criação do MediaRecorder
      // falhar depois do microfone concedido, o stream é interrompido no
      // catch; (3) o timer é limpo quando o microfone responde a tempo.
      // 15 s: tempo suficiente para ler e responder o pedido de permissão
      // na primeira vez, sem deixar o botão pendurado para sempre.
      let timedOut = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const micPromise = navigator.mediaDevices.getUserMedia({ audio: true });
      micPromise
        .then((lateStream) => {
          if (timedOut) lateStream.getTracks().forEach((t) => t.stop());
        })
        .catch(() => {
          /* negação ou erro: o race já trata */
        });
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          reject(new Error('mic-timeout'));
        }, 15000);
      });
      try {
        stream = await Promise.race([micPromise, timeoutPromise]);
      } finally {
        if (timer) clearTimeout(timer);
      }
      if (!stream) throw new Error('mic-indisponivel');
      streamRef.current = stream;
      chunksRef.current = [];
      bytesRef.current = 0;
      const rec = new MediaRecorder(stream);
      mediaRecorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
          bytesRef.current += e.data.size;
          // Chegou perto do teto: a captura para sozinha, sem perder o trecho.
          if (bytesRef.current >= RECORD_AUTO_STOP_BYTES) {
            setLimitReached(true);
            stopCapture();
          }
        }
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setLocalUrl(url);
        (audioRef as React.MutableRefObject<HTMLAudioElement | null>).current?.load?.();
      };
      // O intervalo de 1000 ms é obrigatório para o auto-stop funcionar:
      // sem ele, o `ondataavailable` só dispara quando a gravação é
      // interrompida, o contador de bytes nunca cresce durante a gravação
      // e o limite de 9 MB nunca é atingido no meio da captura.
      rec.start(1000);
      setRecording(true);
    } catch {
      // Se o microfone foi concedido mas algo falhou depois (ex.: a
      // criação do MediaRecorder), o stream não pode ficar ligado.
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      streamRef.current = null;
      setError('Não consegui acessar o microfone. Verifique a permissão do navegador e tente de novo.');
    }
  };

  const handleConsent = async () => {
    const res = await saveConsent();
    if (res.ok) setConsent(true);
  };

const MAX_RECORDING_BYTES = 10 * 1024 * 1024; // 10 MB — igual ao limite do bucket no Supabase.
// A captura para sozinha um pouco antes do limite (9 MB): o trecho gravado
// continua enviável e a gravação nunca passa do teto do bucket.
const RECORD_AUTO_STOP_BYTES = 9 * 1024 * 1024;

  const submit = async () => {
    if (!localUrl) return;
    setUploading(true);
    setError('');
    try {
      const blob = await (await fetch(localUrl)).blob();
      // Trava no navegador, antes do upload: gravação acima de 10 MB nem sai do aparelho.
      if (blob.size > MAX_RECORDING_BYTES) {
        setError('Gravação muito grande (limite de 10 MB). Grave um trecho mais curto e tente de novo.');
        return;
      }
      const path = `${studentId}/${missionId}/${Date.now()}.webm`;
      const supabase = createClient();
      const { error: upErr } = await supabase.storage.from('recordings').upload(path, blob, {
        contentType: blob.type || 'audio/webm',
        upsert: false,
      });
      if (upErr) throw new Error(upErr.message);
      const res = await submitRecording(
        missionId,
        path,
        { criteria: stars, note },
      );
      if (!res.ok) throw new Error('Não consegui enviar a gravação.');
      setDone(true);
      onSubmitted?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao enviar a gravação.');
    } finally {
      setUploading(false);
    }
  };

  if (!consent) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
        <p className="font-extrabold text-amber-900">Antes de gravar — consentimento</p>
        <p className="mt-1 text-sm text-amber-900">
          Sua gravação fica guardada de forma privada e é ouvida apenas por você e pelo seu professor,
          para corrigir som, embocadura e ritmo na aula. Ela não é compartilhada com outros alunos nem
          usada para nenhum outro fim. O app não analisa sua afinação ou ritmo automaticamente.
        </p>
        <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm font-bold text-amber-900">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5"
          />
          Eu entendo e concordo que minhas gravações sejam ouvidas pelo professor.
        </label>
        <button
          disabled={!consentChecked}
          onClick={handleConsent}
          className="mt-3 rounded-xl bg-leaf px-5 py-3 font-extrabold text-white disabled:opacity-50"
        >
          Concordar e continuar
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-leaf bg-leaf-light/50 p-4">
        <p className="font-extrabold text-green-900">✅ Gravação enviada!</p>
        <p className="text-sm text-green-900">
          O professor vai ouvir e responder na próxima aula (ou pedir revisão, se precisar). Missão concluída — +20 XP.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="mb-3 font-extrabold text-stone-800">Gravar e se autoavaliar</p>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!recording ? (
          <button
            onClick={startRecording}
            className="rounded-xl bg-red-500 px-5 py-3 font-extrabold text-white hover:bg-red-600"
          >
            ● Gravar
          </button>
        ) : (
          <button
            onClick={stopCapture}
            className="animate-pulse rounded-xl bg-red-600 px-5 py-3 font-extrabold text-white"
          >
            ■ Parar gravação
          </button>
        )}
        {localUrl && (
          <audio ref={audioRef} src={localUrl} controls className="max-w-full" />
        )}
      </div>
      {error && <p className="mb-3 text-sm font-bold text-red-600">{error}</p>}
      {limitReached && localUrl && (
        <p className="mb-3 text-sm font-bold text-amber-700">
          A gravação parou sozinha no limite de 9 MB. Dá para enviar este trecho — ou grave um
          mais curto.
        </p>
      )}
      {localUrl && (
        <>
          <p className="mb-2 text-sm font-bold text-stone-700">
            Ouça a sua gravação e avalie com sinceridade (1 a 5 estrelas por critério):
          </p>
          {criteria.map((c) => (
            <div key={c.id} className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-stone-700">{c.label}</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setStars((s) => ({ ...s, [c.id]: n }))}
                    className={`text-2xl ${(stars[c.id] ?? 0) >= n ? 'text-honey' : 'text-stone-300'}`}
                    aria-label={`${n} estrelas`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
          ))}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="O que aconteceu? (ex.: saiu limpo; falhou no Dó grave; o ritmo saiu)"
            className="mb-3 w-full rounded-xl border border-stone-300 p-3 text-sm"
            rows={2}
          />
          <button
            onClick={submit}
            disabled={uploading || criteria.some((c) => !stars[c.id])}
            className="w-full rounded-xl bg-leaf px-5 py-3 font-extrabold text-white hover:bg-leaf-dark disabled:opacity-50"
          >
            {uploading ? 'Enviando…' : 'Enviar gravação e concluir a missão (+20 XP)'}
          </button>
          <p className="mt-2 text-xs text-stone-500">
            Marcar 1–2 estrelas num critério registra a dificuldade — o app sugere exercícios de reforço para ela.
          </p>
        </>
      )}
    </div>
  );
}
