"use client";

import { useCallback, useState, type KeyboardEvent } from "react";
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { cn } from "@/lib/utils";

interface BrainDumpProps {
  isParsing: boolean;
  onAnalyze: (text: string) => Promise<boolean>;
}

const EXAMPLE_PROMPTS = [
  "Завтра до 15:00 сдать отчёт клиенту, сегодня вечером купить продукты и на неделе записаться к стоматологу",
  "Срочно оплатить интернет до 21:00, позвонить курьеру и выбрать фильм на выходные",
  "Подготовить презентацию к пятнице, начать курс по TypeScript и разобрать старые закладки",
];

export function BrainDump({ isParsing, onAnalyze }: BrainDumpProps) {
  const [text, setText] = useState("");
  const [localHint, setLocalHint] = useState<string | null>(null);

  const handleFinalTranscript = useCallback((chunk: string) => {
    setText((prev) => {
      const trimmedPrev = prev.trimEnd();
      return trimmedPrev ? `${trimmedPrev} ${chunk}` : chunk;
    });
  }, []);

  const {
    isSupported,
    isListening,
    interimTranscript,
    error: speechError,
    clearError,
    stopListening,
    toggleListening,
  } = useSpeechRecognition({
    lang: "ru-RU",
    onFinalTranscript: handleFinalTranscript,
  });

  const handleSubmit = async () => {
    const combined = [text.trim(), interimTranscript.trim()]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (!combined) {
      setLocalHint("Введите или продиктуйте хотя бы одну задачу.");
      return;
    }

    if (isListening) {
      stopListening();
    }

    setLocalHint(null);
    const ok = await onAnalyze(combined);
    if (ok) {
      setText("");
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (!isParsing) {
        void handleSubmit();
      }
    }
  };

  return (
    <section
      aria-label="Brain Dump — умный ввод задач"
      className="glass-panel rounded-2xl p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
                <Wand2 className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                Brain Dump — умный ввод
              </h2>
            </div>
            <p className="text-xs text-slate-400 sm:text-sm">
              Запишите или продиктуйте дела сплошным текстом — ИИ сам определит
              дедлайны, категории и приоритеты.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="glass-pill rounded-full px-2.5 py-1 text-[11px] font-medium text-slate-300">
              Голос: RU
            </span>
            <span className="hidden glass-pill rounded-full px-2.5 py-1 font-mono text-[11px] text-slate-400 sm:inline-flex">
              Ctrl + Enter
            </span>
          </div>
        </div>

        {/* Input box with voice button */}
        <div className="relative">
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              if (localHint) setLocalHint(null);
            }}
            onKeyDown={handleKeyDown}
            disabled={isParsing}
            rows={3}
            placeholder="Например: «Завтра до 15:00 сдать отчёт, записаться к стоматологу на неделе и оплатить интернет сегодня»..."
            className="glass-input w-full resize-none rounded-xl px-4 py-3.5 pr-14 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 disabled:opacity-60"
          />

          {/* Clear text button when non-empty */}
          {text && !isParsing && (
            <button
              type="button"
              onClick={() => setText("")}
              title="Очистить поле"
              className="absolute top-3 right-13 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {/* Microphone button */}
          <button
            type="button"
            onClick={toggleListening}
            disabled={!isSupported || isParsing}
            aria-label={
              isListening
                ? "Остановить голосовой ввод"
                : "Включить голосовой ввод (русский)"
            }
            title={
              !isSupported
                ? "Голосовой ввод не поддерживается в этом браузере (используйте Chrome или Edge)"
                : isListening
                  ? "Нажмите, чтобы остановить запись"
                  : "Продиктовать задачи голосом (RU)"
            }
            className={cn(
              "absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-xl border transition-all",
              !isSupported
                ? "cursor-not-allowed border-white/10 bg-white/5 text-slate-500"
                : isListening
                  ? "mic-recording-pulse border-rose-400/70 bg-rose-500/25 text-rose-200"
                  : "border-white/12 bg-white/[0.06] text-slate-200 hover:border-indigo-400/50 hover:bg-indigo-500/20 hover:text-white"
            )}
          >
            {isListening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Live speech interim indicator */}
        {isListening && (
          <div className="flex items-center gap-2.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-rose-400" />
            <span className="font-medium">Слушаю (RU):</span>
            <span className="truncate text-rose-100/90">
              {interimTranscript || "говорите, текст появится автоматически..."}
            </span>
          </div>
        )}

        {/* Warnings / Errors */}
        {(speechError || localHint || !isSupported) && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                {speechError ??
                  localHint ??
                  "В этом браузере Web Speech API недоступен — можно вводить задачи текстом."}
              </span>
            </div>
            {speechError && (
              <button
                type="button"
                onClick={clearError}
                className="rounded p-0.5 text-amber-200/80 hover:bg-white/10 hover:text-amber-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Quick samples + submit button */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] text-slate-500">Примеры:</span>
            {EXAMPLE_PROMPTS.map((sample, index) => (
              <button
                key={sample}
                type="button"
                disabled={isParsing}
                onClick={() => {
                  setText(sample);
                  setLocalHint(null);
                }}
                className="glass-pill rounded-full px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-indigo-400/40 hover:bg-indigo-500/15 hover:text-white disabled:opacity-50"
              >
                Сценарий #{index + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={isParsing}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all",
              "bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500",
              "hover:brightness-110 active:scale-[0.99]",
              "disabled:cursor-not-allowed disabled:opacity-60",
              "shadow-indigo-500/25"
            )}
          >
            {isParsing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Разбираем задачи...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Разобрать с помощью ИИ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
