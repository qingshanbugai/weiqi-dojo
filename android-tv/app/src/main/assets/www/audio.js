/**
 * 纯代码 Web Audio API 围棋音效合成器
 * 无需任何外部音频文件，支持木质落子声、提子清音、通关和弦与错误提示
 */
(function (global) {
  let audioCtx = null;
  let muted = false;
  let voiceEnabled = true; // 默认开启语音提示
  let bgmEnabled = true;   // 默认开启古风背景音乐
  let bgmTimer = null;
  let bgmGain = null;
  let bgmStep = 0;
  let cachedVoice = null;
  let currentAudioEl = null;

  function inferVoiceKey(text) {
    if (!text) return null;
    if (text.includes('已有棋子')) return 'rule_occupied';
    if (text.includes('没有气')) return 'rule_suicide';
    if (text.includes('正在打劫')) return 'rule_ko';
    if (text.includes('全局同型')) return 'rule_superko';
    if (text.includes('不能下')) return 'rule_generic';

    if (text.includes('吃掉了对方')) return 'coach_capture';
    if (text.includes('及时救援')) return 'coach_save';
    if (text.includes('叫“打吃”')) return 'coach_atari';
    if (text.includes('只有 1 口气，容易被吃')) return 'coach_warn_atari';
    if (text.includes('金角银边')) return 'coach_corner';
    if (text.includes('白棋刚才吃掉了')) return 'coach_ai_captured';

    if (text.includes('一口气提掉对方')) return 'sug_capture';
    if (text.includes('长气逃生')) return 'sug_save';
    if (text.includes('“打吃”白棋')) return 'sug_atari';
    if (text.includes('三线、四线')) return 'sug_corner';
    if (text.includes('稳步扩大你的地盘')) return 'sug_expand';

    if (text.includes('晋升')) return 'congrats_rank';
    if (text.includes('通关全部')) return 'congrats_all_clear';
    if (text.includes('对局胜利') || text.includes('你赢了')) return 'congrats_battle_win';
    if (text.includes('才能解锁')) return 'skin_locked';
    return null;
  }

  function stopVoice() {
    if (currentAudioEl) {
      try {
        currentAudioEl.pause();
        currentAudioEl.currentTime = 0;
      } catch (_) {}
      currentAudioEl = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function pickXiaoxiaoVoice() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return null;

    // 1. 优先匹配微软“晓晓”自然音色
    const xiaoxiao = voices.find((v) => /xiaoxiao|晓晓/i.test(v.name));
    if (xiaoxiao) return xiaoxiao;

    // 2. 降级匹配其他自然中文女声（如 Tingting / Yunxi / zh-CN）
    const zhNatural = voices.find(
      (v) => /zh[-_]cn/i.test(v.lang) && /natural|ting|hui|yaoyao|female/i.test(v.name)
    );
    if (zhNatural) return zhNatural;

    return voices.find((v) => /^zh/i.test(v.lang)) || null;
  }

  if (typeof window !== 'undefined' && window.speechSynthesis) {
    cachedVoice = pickXiaoxiaoVoice();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = () => {
        cachedVoice = pickXiaoxiaoVoice();
      };
    }
  }

  function setVoiceEnabled(val) {
    voiceEnabled = !!val;
    if (!voiceEnabled) stopVoice();
  }

  function isVoiceEnabled() {
    return voiceEnabled;
  }

  function setBgmEnabled(val) {
    bgmEnabled = !!val;
    if (!bgmEnabled || muted) {
      stopBgm();
    } else {
      startBgm();
    }
  }

  function isBgmEnabled() {
    return bgmEnabled;
  }

  function duckBgm(ducked) {
    if (!bgmGain || !audioCtx) return;
    try {
      const target = ducked ? 0.025 : 0.085;
      bgmGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.12);
    } catch (_) {}
  }

  /**
   * 启动轻柔的古风五声音阶（宫商角徵羽）背景轻音乐循环
   */
  function startBgm() {
    if (muted || !bgmEnabled || bgmTimer) return;
    const ctx = getCtx();
    if (!ctx) return;
    if (!bgmGain) {
      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.085;
      bgmGain.connect(ctx.destination);
    }
    // 悠扬五声音阶旋律 (C4 D4 E4 G4 A4 C5 D5 E5)
    const melody = [261.63, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63, 293.66, 329.63, 440.0, 392.0, 293.66];
    bgmTimer = setInterval(() => {
      if (muted || !bgmEnabled) return;
      const c = getCtx();
      if (!c || c.state !== 'running') return;
      const now = c.currentTime;
      const freq = melody[bgmStep % melody.length];
      bgmStep++;

      const osc = c.createOscillator();
      const noteGain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.linearRampToValueAtTime(0.6, now + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      osc.connect(noteGain);
      noteGain.connect(bgmGain);
      osc.start(now);
      osc.stop(now + 1.5);
    }, 1150);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function speakFallback(text) {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const cleanText = String(text).replace(/[🎉🏆🌱🫧🎯⚡🏅👑💡📖🎓🤖👥🔢🪵🎋🌌👆🗣️]/g, '').trim();
      if (!cleanText) return;
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'zh-CN';
      utter.rate = 0.98;
      utter.pitch = 1.05;
      if (!cachedVoice) cachedVoice = pickXiaoxiaoVoice();
      if (cachedVoice) utter.voice = cachedVoice;
      synth.speak(utter);
    } catch (_) {}
  }

  /**
   * 优先播放微软晓晓神经网络语音 MP3（zh-CN-XiaoxiaoNeural），无对应 MP3 时平滑降级
   */
  function speak(text, voiceKey = null) {
    if (muted || !voiceEnabled) return;
    stopVoice();

    const key = voiceKey || inferVoiceKey(text);
    if (key && typeof window !== 'undefined' && typeof window.Audio !== 'undefined') {
      try {
        const audio = new window.Audio(`voices/${key}.mp3`);
        currentAudioEl = audio;
        duckBgm(true);
        audio.onended = () => duckBgm(false);
        audio.onerror = () => duckBgm(false);
        audio.play().catch(() => {
          duckBgm(false);
          if (currentAudioEl === audio) {
            currentAudioEl = null;
            speakFallback(text);
          }
        });
        return;
      } catch (_) {}
    }
    speakFallback(text);
  }

  function getCtx() {
    if (muted) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function setMuted(val) {
    muted = !!val;
    if (muted) {
      stopVoice();
      stopBgm();
    } else if (bgmEnabled) {
      startBgm();
    }
  }

  function isMuted() {
    return muted;
  }

  /**
   * 模拟蛤碁石落在榧木棋盘上的清脆敲击声
   */
  function playPlaceStone() {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. 短促高频敲击瞬态
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(1150, now);
    osc1.frequency.exponentialRampToValueAtTime(240, now + 0.045);

    gain1.gain.setValueAtTime(0.32, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.06);

    // 2. 低频木腔共鸣
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(195, now);
    osc2.frequency.exponentialRampToValueAtTime(95, now + 0.09);

    gain2.gain.setValueAtTime(0.28, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.1);
  }

  /**
   * 提子清脆铃音（连提多子音调更高）
   */
  function playCapture(count = 1) {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 587.33 * Math.pow(1.06, Math.min(count, 5)); // D5 起步

    [0, 0.06].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * (idx === 1 ? 1.25 : 1), now + offset);
      gain.gain.setValueAtTime(0.22, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    });
  }

  /**
   * 过关 / 胜利和弦
   */
  function playWin() {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * 错步柔和提示音
   */
  function playError() {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(155, now + 0.16);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  global.GoAudio = {
    setMuted,
    isMuted,
    setVoiceEnabled,
    isVoiceEnabled,
    setBgmEnabled,
    isBgmEnabled,
    startBgm,
    stopBgm,
    speak,
    playPlaceStone,
    playCapture,
    playWin,
    playError,
  };
})(window);
