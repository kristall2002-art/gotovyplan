"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Mic, RotateCw, Square } from "lucide-react";
import { transcribeAudio, warmVoice } from "@/lib/api";
import { DataConsent } from "@/components/ConsentBoxes";
import { useConsent } from "@/lib/consent";
import { PieceRecorder, voiceBusy } from "@/lib/recorder";

const LIMIT_SEC = 15 * 60; // дольше описание не влезет в заявку
const AT_ONCE = 2; // сколько кусков распознаём одновременно
const RETRY_MS = [2000, 6000, 15000];

const KEYBOARD_TIP = "Можно и без этой кнопки: нажми на поле ниже и включи микрофон на клавиатуре телефона.";

interface Props {
  onText: (text: string) => void;
  disabled?: boolean;
}

interface Piece {
  audio: Blob;
  state: "wait" | "sent" | "done" | "failed";
  text: string;
}

function micProblem(e: unknown): string {
  const name = (e as DOMException)?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return `Нет доступа к микрофону. Разреши его для этого сайта в настройках браузера и нажми ещё раз. Если страница открылась внутри Telegram, открой её в обычном браузере. ${KEYBOARD_TIP}`;
  if (name === "NotFoundError") return `Микрофон не найден. Проверь, подключён ли он. ${KEYBOARD_TIP}`;
  if (name === "NotReadableError") return "Микрофон занят другой программой или звонком. Освободи его и нажми ещё раз.";
  return `В этом окне запись не работает. Открой страницу в обычном браузере: Chrome, Яндекс или Safari. ${KEYBOARD_TIP}`;
}

export function VoiceRecorder({ onText, disabled }: Props) {
  const [phase, setPhase] = useState<"idle" | "asking" | "recording">("idle");
  const [sec, setSec] = useState(0);
  const [level, setLevel] = useState(0);
  const [left, setLeft] = useState(0); // куски, текст которых ещё не готов
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [askConsent, setAskConsent] = useState(false);
  const consentGiven = useConsent();

  const recorder = useRef<PieceRecorder | null>(null);
  const pieces = useRef<Piece[]>([]);
  const gone = useRef(false);
  const heard = useRef(false); // распозналось ли хоть слово за эту запись
  const give = useRef(onText);
  useEffect(() => {
    give.current = onText;
  });

  const recording = phase === "recording";
  const busy = phase !== "idle" || left > 0;

  useEffect(() => {
    voiceBusy.set(busy);
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault(); // не закрыть страницу с недописанным текстом
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  useEffect(() => {
    if (!disabled) warmVoice();
  }, [disabled]);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      recorder.current?.stop();
      voiceBusy.set(false);
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const from = Date.now();
    const t = setInterval(() => {
      const s = Math.floor((Date.now() - from) / 1000);
      setSec(s);
      if (s >= LIMIT_SEC) recorder.current?.stop();
    }, 500);
    return () => clearInterval(t);
  }, [recording]);

  /** Готовое отдаём строго по порядку речи и двигаем очередь дальше. */
  function pump() {
    if (gone.current) return;
    const q = pieces.current;
    while (q[0]?.state === "done") {
      const { text } = q.shift()!;
      if (text) {
        heard.current = true;
        give.current(text);
      }
    }
    setLeft(q.length);
    setFailed(q.some((p) => p.state === "failed"));
    for (const p of q) {
      if (q.filter((x) => x.state === "sent").length >= AT_ONCE) break;
      if (p.state === "wait") void recognize(p);
    }
  }

  async function recognize(p: Piece) {
    p.state = "sent";
    for (let n = 0; ; n++) {
      try {
        p.text = (await transcribeAudio(p.audio)).trim();
        p.state = "done";
        break;
      } catch {
        if (gone.current) return;
        if (n >= RETRY_MS.length) {
          p.state = "failed"; // запись цела: кнопка «Повторить»
          break;
        }
        await new Promise((r) => setTimeout(r, RETRY_MS[n]));
      }
    }
    pump();
  }

  function retry() {
    pieces.current.forEach((p) => {
      if (p.state === "failed") p.state = "wait";
    });
    pump();
  }

  async function start() {
    if (disabled || phase !== "idle") return;
    if (!consentGiven) {
      setAskConsent(true); // голос — тоже данные: сначала согласие, потом запись
      return;
    }
    setNote(null);
    setSec(0);
    setPhase("asking");
    heard.current = false;
    // звуковой движок создаём сразу по нажатию: позже iPhone его не включит
    const ctx = typeof AudioContext === "undefined" ? null : new AudioContext();
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder.current = new PieceRecorder(stream, ctx, {
        onPiece: (audio) => {
          pieces.current.push({ audio, state: "wait", text: "" });
          pump();
        },
        onLevel: setLevel,
        onEnd: (reason) => {
          recorder.current = null;
          if (gone.current) return;
          setPhase("idle");
          setLevel(0);
          if (reason === "lost") setNote("Запись прервалась: микрофон отключился. Всё сказанное до этого сохранено, нажми на кнопку и продолжай.");
        },
      });
      setPhase("recording");
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
      setPhase("idle");
      setNote(micProblem(e));
    }
  }

  // Договорил, всё распозналось, а слов нет: микрофон не слышит
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy && !heard.current) setNote((n) => n ?? "Речь не расслышали. Поднеси телефон ближе и скажи ещё раз.");
    wasBusy.current = phase === "recording" || left > 0;
  }, [busy, phase, left]);

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={recording ? () => recorder.current?.stop() : start}
        disabled={phase === "asking" || disabled}
        aria-label={recording ? "Остановить запись" : "Начать запись"}
        className={`w-20 h-20 rounded-full grid place-items-center text-white transition-all ${
          recording ? "bg-rose-500 hover:bg-rose-600" : "bg-[var(--accent)] hover:opacity-90 hover:scale-105 disabled:opacity-50"
        }`}
        style={{
          boxShadow: recording ? `0 0 0 ${4 + level * 18}px rgba(244,63,94,0.25)` : "0 0 25px rgba(14,165,233,0.4)",
        }}
      >
        {phase === "asking" ? <Loader2 size={28} className="animate-spin" /> : recording ? <Square size={28} fill="currentColor" /> : <Mic size={32} />}
      </button>

      {askConsent && !consentGiven && (
        <div className="max-w-md">
          <p className="text-sm mb-2 text-center">Перед записью нужно согласие. Поставь галочку и нажми на микрофон ещё раз.</p>
          <DataConsent />
        </div>
      )}
      <div aria-live="polite" className="text-center text-sm space-y-2 max-w-md">
        {phase === "asking" && <p className="text-[var(--muted)]">Разреши доступ к микрофону.</p>}
        {recording && (
          <p className="text-rose-500">
            Слушаю, {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}. Паузы не мешают. Закончишь — нажми ещё раз.
          </p>
        )}
        {left > 0 && !failed && (
          <p className="text-[var(--muted)] inline-flex items-center gap-1.5">
            <Loader2 size={14} className="animate-spin" /> {recording ? "Текст появляется в поле ниже" : "Дописываем последние слова"}
          </p>
        )}
        {failed && (
          <div className="text-rose-500">
            <p>Часть речи пока не превратилась в текст. Запись цела, не закрывай страницу.</p>
            <button
              type="button"
              onClick={retry}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-500/40 font-medium"
            >
              <RotateCw size={14} /> Повторить
            </button>
          </div>
        )}
        {note && (
          <p className="text-rose-500">
            <AlertTriangle size={14} className="inline mr-1.5 -mt-0.5" />
            {note}
          </p>
        )}
      </div>
    </div>
  );
}
