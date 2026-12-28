"use client";

import { createStore } from "@/lib/store";

// Голос ещё пишется или превращается в текст: заявку в это время не отправляем, иначе потеряются последние слова.
export const voiceBusy = createStore(false);
export const VOICE_BUSY_TEXT = "Голос ещё превращается в текст. Останови запись, дождись последних слов и отправь.";

// Пишем кусками и режем на паузах: текст появляется по ходу речи, а сбой стоит одного куска, не всей записи.
// До 28 с, потому что распознаватель слушает окнами по 30 с.
const MIN_MS = 9000;
const SOFT_MS = 18000;
const MAX_MS = 28000;
const TICK_MS = 100;

export type EndReason = "stop" | "lost";

interface Handlers {
  onPiece: (audio: Blob) => void;
  onLevel: (level: number) => void; // 0…1, для полоски «тебя слышно»
  onEnd: (reason: EndReason) => void;
}

interface Piece {
  rec: MediaRecorder;
  silent: boolean;
}

export class PieceRecorder {
  private cur: Piece | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private analyser: AnalyserNode | null = null;
  private startedAt = 0;
  private quietSince = 0;
  private loudest = 0; // самое громкое в куске
  private floor = 0.01; // шум комнаты
  private open = 0; // куски, которые ещё дописываются
  private ended: EndReason | null = null;
  private wake: WakeLockSentinel | null = null;

  constructor(private stream: MediaStream, private ctx: AudioContext | null, private h: Handlers) {
    if (ctx) {
      void ctx.resume();
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(this.analyser);
    }
    // звонок, отключённая гарнитура, отозванный доступ: сохраняем сказанное
    stream.getAudioTracks()[0]?.addEventListener("ended", () => this.finish("lost"));
    this.next();
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.stayAwake();
    document.addEventListener("visibilitychange", this.stayAwake);
  }

  stop() {
    this.finish("stop");
  }

  // экран не гаснет, пока человек говорит
  private stayAwake = () => {
    if (this.ended || document.visibilityState !== "visible") return;
    navigator.wakeLock?.request("screen").then((w) => {
      if (this.ended) void w.release();
      else this.wake = w;
    }).catch(() => {});
  };

  /** Новый кусок начинаем раньше, чем закрываем прежний: между ними ничего не теряется. */
  private next() {
    const mimeType = ["audio/webm;codecs=opus", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m));
    const piece: Piece = { rec: new MediaRecorder(this.stream, { mimeType, audioBitsPerSecond: 48000 }), silent: false };
    const parts: Blob[] = [];
    piece.rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    piece.rec.onerror = () => this.finish("lost");
    piece.rec.onstop = () => {
      this.open--;
      if (parts.length && !piece.silent) this.h.onPiece(new Blob(parts, { type: parts[0].type }));
      if (this.ended && !this.open) this.h.onEnd(this.ended);
    };
    piece.rec.start();
    this.open++;
    this.close();
    this.cur = piece;
    this.startedAt = performance.now();
    this.quietSince = 0;
    this.loudest = 0;
  }

  /** Полную тишину не отправляем: распознаватель на ней выдумывает слова. */
  private close() {
    if (!this.cur) return;
    this.cur.silent = this.hears() && this.loudest < 0.004;
    if (this.cur.rec.state !== "inactive") this.cur.rec.stop();
    this.cur = null;
  }

  private hears() {
    return this.analyser !== null && this.ctx?.state === "running";
  }

  private tick() {
    const now = performance.now();
    const age = now - this.startedAt;
    let level = 0;
    if (this.analyser && this.hears()) {
      const buf = new Float32Array(this.analyser.fftSize);
      this.analyser.getFloatTimeDomainData(buf);
      level = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
      this.loudest = Math.max(this.loudest, level);
      this.floor = level < this.floor ? level : this.floor * 1.005 + 1e-6;
      if (level > Math.max(this.floor * 3, 0.006)) this.quietSince = 0;
      else this.quietSince ||= now;
      this.h.onLevel(Math.min(1, level * 8));
    }
    const pause = this.quietSince ? now - this.quietSince : 0;
    if (age > MAX_MS || (age > SOFT_MS && pause > 250) || (age > MIN_MS && pause > 600)) {
      try {
        this.next();
      } catch {
        this.startedAt = now; // телефон не дал вторую запись рядом с первой: прежний кусок просто станет длиннее
      }
    }
  }

  private finish(reason: EndReason) {
    if (this.ended) return;
    this.ended = reason;
    clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.stayAwake);
    void this.wake?.release();
    this.close();
    if (!this.open) this.h.onEnd(reason); // запись уже закрылась сама вместе с микрофоном
    this.stream.getTracks().forEach((t) => t.stop());
    void this.ctx?.close();
  }
}
