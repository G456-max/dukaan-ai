let audioCtx = null;
let voicesCache = [];

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playBeep(mode = 'start') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = mode === 'start' ? 660 : 440;
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Ignore audio context restrictions
  }
}

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function initSpeechVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const load = () => {
    voicesCache = window.speechSynthesis.getVoices() || [];
  };
  load();
  if ('onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = load;
  }
}

export function findVoiceForLanguage(lang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || voicesCache;
  if (!voices || voices.length === 0) return null;

  const target = String(lang || '').toLowerCase();
  const prefix = target.split('-')[0];

  const exact = voices.find((v) => String(v.lang || '').toLowerCase() === target);
  if (exact) return exact;

  const byPrefix = voices.find((v) => String(v.lang || '').toLowerCase().startsWith(prefix + '-') || String(v.lang || '').toLowerCase() === prefix);
  return byPrefix || null;
}

export function speakText(text, lang, times = 1) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
      resolve({ spoken: false, reason: 'unavailable' });
      return;
    }

    const voice = findVoiceForLanguage(lang);
    if (!voice) {
      resolve({ spoken: false, reason: 'no_voice' });
      return;
    }

    try {
      window.speechSynthesis.cancel();
      let remaining = Math.max(1, times);
      let settled = false;
      const safetyTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ spoken: true, timedOut: true });
        }
      }, 6000 * remaining);

      const finish = (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        resolve(res);
      };

      const speakOnce = () => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.voice = voice;
        utterance.rate = 0.95;
        utterance.pitch = 1.0;

        utterance.onend = () => {
          remaining -= 1;
          if (remaining > 0) {
            setTimeout(speakOnce, 250);
          } else {
            finish({ spoken: true });
          }
        };
        utterance.onerror = () => {
          finish({ spoken: false, reason: 'error' });
        };

        window.speechSynthesis.speak(utterance);
      };

      speakOnce();
    } catch {
      resolve({ spoken: false, reason: 'error' });
    }
  });
}

export function stopSpeaking() {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }
}

export function createSpeechController({
  onInterim,
  onFinal,
  onListeningChange,
  onError,
  onNoSpeech,
}) {
  let recognition = null;
  let isListening = false;
  let manualStop = false;
  let deliveredResult = false;
  let heardSpeech = false;
  let latestTranscript = '';
  let noSpeechTimer = null;
  let silenceTimer = null;

  function clearTimers() {
    if (noSpeechTimer) {
      clearTimeout(noSpeechTimer);
      noSpeechTimer = null;
    }
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  }

  function finishSession() {
    clearTimers();
    if (!isListening && deliveredResult) return;
    isListening = false;
    onListeningChange?.(false);

    if (!deliveredResult) {
      const cleaned = latestTranscript.trim();
      if (cleaned) {
        deliveredResult = true;
        onFinal?.(cleaned);
      } else if (!manualStop && !heardSpeech) {
        deliveredResult = true;
        onNoSpeech?.();
      }
    }
  }

  function start(lang) {
    if (!isSpeechRecognitionSupported()) {
      onError?.('unsupported');
      return false;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      onError?.('no_internet');
      return false;
    }

    stopSpeaking();
    clearTimers();

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SR();
    recognition.lang = lang || 'te-IN';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    manualStop = false;
    deliveredResult = false;
    heardSpeech = false;
    latestTranscript = '';
    isListening = true;

    playBeep('start');
    onListeningChange?.(true);

    // 5 seconds initial no-speech timeout
    noSpeechTimer = setTimeout(() => {
      if (isListening && !heardSpeech) {
        try {
          recognition?.stop();
        } catch {
          // Ignore
        }
        clearTimers();
        isListening = false;
        deliveredResult = true;
        playBeep('stop');
        onListeningChange?.(false);
        onNoSpeech?.();
      }
    }, 5000);

    recognition.onspeechstart = () => {
      heardSpeech = true;
      if (noSpeechTimer) {
        clearTimeout(noSpeechTimer);
        noSpeechTimer = null;
      }
    };

    recognition.onresult = (event) => {
      heardSpeech = true;
      if (noSpeechTimer) {
        clearTimeout(noSpeechTimer);
        noSpeechTimer = null;
      }

      const finalChunks = [];
      let interimChunk = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = String(res[0]?.transcript || '').trim();
        if (!text) continue;
        if (res.isFinal) {
          if (finalChunks[finalChunks.length - 1] !== text) {
            finalChunks.push(text);
          }
        } else {
          interimChunk += (interimChunk ? ' ' : '') + text;
        }
      }

      const combined = [...finalChunks, interimChunk].filter(Boolean).join(' ').trim();
      if (combined) {
        latestTranscript = combined;
        onInterim?.(combined);
      }

      // Stop after 1.5 seconds of silence
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        if (isListening) {
          stop();
        }
      }, 1500);
    };

    recognition.onerror = (event) => {
      const code = event?.error || 'unknown';
      if (code === 'aborted' && manualStop) {
        finishSession();
        return;
      }
      clearTimers();
      isListening = false;
      onListeningChange?.(false);

      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') {
        deliveredResult = true;
        onError?.('mic_denied');
      } else if (code === 'network') {
        deliveredResult = true;
        onError?.('network');
      } else if (code === 'no-speech') {
        if (!deliveredResult) {
          deliveredResult = true;
          onNoSpeech?.();
        }
      } else {
        deliveredResult = true;
        onError?.('unknown');
      }
    };

    recognition.onend = () => {
      finishSession();
    };

    try {
      recognition.start();
      return true;
    } catch {
      clearTimers();
      isListening = false;
      onListeningChange?.(false);
      onError?.('unknown');
      return false;
    }
  }

  function stop() {
    if (!isListening) return;
    manualStop = true;
    clearTimers();
    playBeep('stop');
    try {
      recognition?.stop();
    } catch {
      finishSession();
    }
  }

  function toggle(lang) {
    if (isListening) {
      stop();
    } else {
      start(lang);
    }
  }

  return {
    start,
    stop,
    toggle,
    get listening() {
      return isListening;
    },
  };
}
