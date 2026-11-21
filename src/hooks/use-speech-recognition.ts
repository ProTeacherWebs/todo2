"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternativeLike;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  item(index: number): SpeechRecognitionResultLike;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

function getSpeechConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

const emptySubscribe = () => () => {};

function getSpeechSupportedSnapshot(): boolean {
  return getSpeechConstructor() !== null;
}

function mapSpeechErrorRu(errorCode: string): string | null {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Доступ к микрофону запрещён. Разрешите его в настройках браузера.";
    case "audio-capture":
      return "Микрофон не найден. Проверьте подключение устройства.";
    case "no-speech":
      return "Речь не услышана. Попробуйте сказать чуть громче.";
    case "network":
      return "Нет связи со службой распознавания речи браузера.";
    case "aborted":
      return null;
    default:
      return "Не удалось распознать речь. Попробуйте ещё раз.";
  }
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
  onFinalTranscript: (transcriptChunk: string) => void;
}

export interface UseSpeechRecognitionReturn {
  isSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  error: string | null;
  clearError: () => void;
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => void;
}

export function useSpeechRecognition({
  lang = "ru-RU",
  onFinalTranscript,
}: UseSpeechRecognitionOptions): UseSpeechRecognitionReturn {
  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getSpeechSupportedSnapshot,
    () => false
  );

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors if already stopped
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechConstructor();
    if (!RecognitionCtor) {
      setError("Ваш браузер не поддерживает голосовой ввод (Web Speech API).");
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore previous instance stop errors
      }
    }

    setError(null);
    setInterimTranscript("");

    const recognition = new RecognitionCtor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let interimBuffer = "";
      const finalChunks: string[] = [];

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (!transcript) continue;

        if (result.isFinal) {
          const trimmed = transcript.trim();
          if (trimmed) {
            finalChunks.push(trimmed);
          }
        } else {
          interimBuffer += transcript;
        }
      }

      if (finalChunks.length > 0) {
        onFinalRef.current(finalChunks.join(" "));
      }
      setInterimTranscript(interimBuffer.trim());
    };

    recognition.onerror = (event) => {
      const friendly = mapSpeechErrorRu(event.error);
      if (friendly) {
        setError(friendly);
      }
      if (event.error !== "no-speech") {
        setIsListening(false);
        setInterimTranscript("");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript("");
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setError("Не удалось запустить микрофон. Попробуйте снова.");
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, [lang]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    clearError,
    startListening,
    stopListening,
    toggleListening,
  };
}
