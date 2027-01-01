import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { stripFuriganaForSpeech } from '../utils/furigana';

export interface SpeechController {
  speak: (text: string, id: string) => void;
  stop: () => void;
  speakingId: string | null;
  rate: number;
  setRate: (rate: number) => void;
  supported: boolean;
  voicesReady: boolean;
  hasJapaneseVoice: boolean;
  japaneseVoices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  setSelectedVoiceURI: (uri: string) => void;
}

function rankJapaneseVoice(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase();
  let score = 0;
  if (voice.lang.toLowerCase() === 'ja-jp') score += 20;
  else if (voice.lang.toLowerCase().startsWith('ja')) score += 10;
  if (name.includes('natural')) score += 15;
  if (name.includes('nanami') || name.includes('keita')) score += 12;
  if (name.includes('google')) score += 10;
  if (name.includes('kyoko') || name.includes('otoya')) score += 8;
  if (voice.localService) score += 2;
  return score;
}

export function useSpeech(): SpeechController {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesReady, setVoicesReady] = useState(!supported);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [rate, setRate] = useState(0.9);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const currentIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!supported) return;

    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      setVoices(all);
      setVoicesReady(true);
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const japaneseVoices = useMemo(() => {
    return voices
      .filter((v) => v.lang.toLowerCase().startsWith('ja'))
      .sort((a, b) => rankJapaneseVoice(b) - rankJapaneseVoice(a));
  }, [voices]);

  useEffect(() => {
    if (japaneseVoices.length > 0 && !selectedVoiceURI) {
      setSelectedVoiceURI(japaneseVoices[0].voiceURI);
    }
  }, [japaneseVoices, selectedVoiceURI]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    currentIdRef.current = null;
    setSpeakingId(null);
  }, [supported]);

  const speak = useCallback(
    (rawText: string, id: string) => {
      if (!supported) return;

      // Bấm lại đúng nút đang phát thì dừng đọc
      if (currentIdRef.current === id && window.speechSynthesis.speaking) {
        stop();
        return;
      }

      const cleanText = stripFuriganaForSpeech(rawText);
      if (!cleanText) return;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'ja-JP';
      utterance.rate = Math.min(1.0, Math.max(0.7, rate));

      const chosen =
        japaneseVoices.find((v) => v.voiceURI === selectedVoiceURI) ?? japaneseVoices[0];
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      }

      currentIdRef.current = id;
      setSpeakingId(id);

      utterance.onend = () => {
        if (currentIdRef.current === id) {
          currentIdRef.current = null;
          setSpeakingId(null);
        }
      };

      utterance.onerror = () => {
        if (currentIdRef.current === id) {
          currentIdRef.current = null;
          setSpeakingId(null);
        }
      };

      window.speechSynthesis.speak(utterance);
    },
    [supported, rate, japaneseVoices, selectedVoiceURI, stop],
  );

  return {
    speak,
    stop,
    speakingId,
    rate,
    setRate,
    supported,
    voicesReady,
    hasJapaneseVoice: japaneseVoices.length > 0,
    japaneseVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
  };
}
