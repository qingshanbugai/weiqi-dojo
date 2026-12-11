/**
 * 方寸围棋主控制器：Canvas 2D 高清渲染、小老师指点、成长段位与升级礼花恭喜
 */
(function () {
  const {
    EMPTY,
    BLACK,
    WHITE,
    GoBoard,
    pickSmartAIMove,
    analyzePlayerMove,
    getCoachSuggestion,
  } = window.GoEngine;
  const LEVELS = window.GoLevels;
  const { parseSGF, PRO_PUZZLES } = window.GoSGF;
  const Audio = window.GoAudio;

  const canvas = document.getElementById('go-canvas');
  const ctx = canvas.getContext('2d');
  const confettiCanvas = document.getElementById('confetti-canvas');
  const confettiCtx = confettiCanvas.getContext('2d');

  // UI 元素
  const modeBtns = document.querySelectorAll('.mode-btn');
  const muteBtn = document.getElementById('mute-btn');
  const turnBanner = document.getElementById('turn-banner');

  const rankIconEl = document.getElementById('rank-icon');
  const rankNameEl = document.getElementById('rank-name');
  const xpFillEl = document.getElementById('xp-fill');
  const xpTextEl = document.getElementById('xp-text');

  const btnRules = document.getElementById('btn-rules');
  const rulesModal = document.getElementById('rules-modal');
  const closeRules = document.getElementById('close-rules');
  const btnStartFromRules = document.getElementById('btn-start-from-rules');

  const btnStats = document.getElementById('btn-stats');
  const statsModal = document.getElementById('stats-modal');
  const closeStats = document.getElementById('close-stats');
  const btnCloseStats = document.getElementById('btn-close-stats');
  const statsRingFg = document.getElementById('stats-ring-fg');
  const statsWinrateEl = document.getElementById('stats-winrate');
  const statsTotalEl = document.getElementById('stats-total');
  const statsWlEl = document.getElementById('stats-wl');
  const statsCapturesEl = document.getElementById('stats-captures');
  const statsProgressEl = document.getElementById('stats-progress');
  const statsBreakdownEl = document.getElementById('stats-breakdown');
  const themeBtn = document.getElementById('theme-btn');

  const btnSettings = document.getElementById('btn-settings');
  const btnOpenSettingsInline = document.getElementById('btn-open-settings-inline');
  const settingsModal = document.getElementById('settings-modal');
  const closeSettings = document.getElementById('close-settings');
  const btnSaveSettings = document.getElementById('btn-save-settings');
  const battleMetaText = document.getElementById('battle-meta-text');

  const congratsModal = document.getElementById('congrats-modal');
  const congratsBadgeEl = document.getElementById('congrats-badge');
  const congratsTitleEl = document.getElementById('congrats-title');
  const congratsDescEl = document.getElementById('congrats-desc');
  const congratsRewardEl = document.getElementById('congrats-reward');
  const btnCloseCongrats = document.getElementById('btn-close-congrats');

  const campaignPanel = document.getElementById('campaign-panel');
  const proPanel = document.getElementById('pro-panel');
  const battlePanel = document.getElementById('battle-panel');

  const proFiltersEl = document.getElementById('pro-filters');
  const wrongCountEl = document.getElementById('wrong-count');
  const proDotsEl = document.getElementById('pro-dots');
  const proRankBadgeEl = document.getElementById('pro-rank-badge');
  const proTitleEl = document.getElementById('pro-title');
  const proTimerEl = document.getElementById('pro-timer');
  const proGoalEl = document.getElementById('pro-goal');
  const proFeedbackEl = document.getElementById('pro-feedback');
  const btnProRetry = document.getElementById('btn-pro-retry');
  const btnProNext = document.getElementById('btn-pro-next');
  const inputSgfFile = document.getElementById('input-sgf-file');
  const btnAiReview = document.getElementById('btn-ai-review');

  const toggleTourney = document.getElementById('toggle-tourney');
  const tourneyClockEl = document.getElementById('tourney-clock');
  const katagoUrlInput = document.getElementById('katago-url-input');
  const btnTestKatago = document.getElementById('btn-test-katago');
  const katagoStatusText = document.getElementById('katago-status-text');

  const levelDotsEl = document.getElementById('level-dots');
  const levelBadgeEl = document.getElementById('level-badge');
  const levelTitleEl = document.getElementById('level-title');
  const streakBadgeEl = document.getElementById('streak-badge');
  const levelGoalEl = document.getElementById('level-goal');
  const levelTipEl = document.getElementById('level-tip');
  const feedbackBoxEl = document.getElementById('feedback-box');
  const btnRetry = document.getElementById('btn-retry');
  const btnHint = document.getElementById('btn-hint');
  const btnNext = document.getElementById('btn-next');

  const battleBadgeEl = document.getElementById('battle-badge');
  const battleTitleEl = document.getElementById('battle-title');
  const battleDescEl = document.getElementById('battle-desc');
  const blackCapturesEl = document.getElementById('black-captures');
  const whiteCapturesEl = document.getElementById('white-captures');
  const territorySummaryEl = document.getElementById('territory-summary');
  const scoreBlackEl = document.getElementById('score-black');
  const scoreWhiteEl = document.getElementById('score-white');
  const coachBoxEl = document.getElementById('coach-box');
  const coachTextEl = document.getElementById('coach-text');
  const btnCoachSuggest = document.getElementById('btn-coach-suggest');
  const battleFeedbackEl = document.getElementById('battle-feedback');
  const btnUndo = document.getElementById('btn-undo');
  const btnPass = document.getElementById('btn-pass');
  const btnRestartBattle = document.getElementById('btn-restart-battle');

  const toggleLiberties = document.getElementById('toggle-liberties');
  const toggleTerritory = document.getElementById('toggle-territory');
  const toggleMoves = document.getElementById('toggle-moves');
  const toggleConfirm = document.getElementById('toggle-confirm');
  const toggleVoice = document.getElementById('toggle-voice');
  const toggleBgm = document.getElementById('toggle-bgm');
  const oppBtns = document.querySelectorAll('.opp-btn[data-opp]');
  const colorSwitch = document.getElementById('color-switch');
  const colBtns = document.querySelectorAll('.col-btn');
  const labelBlackSide = document.getElementById('label-black-side');
  const labelWhiteSide = document.getElementById('label-white-side');
  const aiLevelSwitch = document.getElementById('ai-level-switch');
  const aiLvBtns = document.querySelectorAll('.ai-lv-btn');
  const handicapSwitch = document.getElementById('handicap-switch');
  const hcpBtns = document.querySelectorAll('.hcp-btn');
  const skinBtns = document.querySelectorAll('.skin-btn');
  const replayBarEl = document.getElementById('replay-bar');
  const replayLabelEl = document.getElementById('replay-label');
  const btnRepStart = document.getElementById('btn-rep-start');
  const btnRepPrev = document.getElementById('btn-rep-prev');
  const btnRepNext = document.getElementById('btn-rep-next');
  const btnRepEnd = document.getElementById('btn-rep-end');

  // 棋盘皮肤配置
  const SKINS = {
    wood: {
      name: '经典榧木',
      unlockXp: 0,
      bgTop: '#e5bd7c',
      bgBot: '#d3a55f',
      grain: 'rgba(135, 88, 30, 0.08)',
      line: '#4a3519',
      coord: 'rgba(74, 53, 25, 0.72)',
      star: '#3b2810',
    },
    bamboo: {
      name: '熊猫竹林',
      unlockXp: 100,
      bgTop: '#cde3b7',
      bgBot: '#b3d197',
      grain: 'rgba(56, 94, 34, 0.08)',
      line: '#2f4f22',
      coord: 'rgba(47, 79, 34, 0.78)',
      star: '#233d18',
    },
    space: {
      name: '星空宇宙',
      unlockXp: 250,
      bgTop: '#1e2742',
      bgBot: '#12182b',
      grain: 'rgba(147, 197, 253, 0.08)',
      line: 'rgba(214, 185, 114, 0.72)',
      coord: 'rgba(214, 224, 245, 0.78)',
      star: '#fbbf24',
    },
  };

  // 儿童成长段位体系
  const RANKS = [
    { minXp: 0, name: '围棋萌新', icon: '🌱' },
    { minXp: 100, name: '数气小能手', icon: '🫧' },
    { minXp: 250, name: '吃子小达人', icon: '🎯' },
    { minXp: 450, name: '手筋小高手', icon: '⚡' },
    { minXp: 700, name: '小小棋士', icon: '🏅' },
    { minXp: 1000, name: '方寸小棋圣', icon: '👑' },
  ];

  // 状态
  let mode = 'campaign';
  let board = new GoBoard(5);
  let currentLevelIdx = 0;
  let levelStepIdx = 0;
  let solvedLevels = new Set();
  let playerXp = 0;
  let levelLocked = false;
  let hintPoint = null;
  let wrongPulsePoint = null;
  let sessionToken = 0; // 防止重置/切换模式时旧定时器串台
  let campaignStreak = 0;
  let levelMistakeMade = false;
  let currentSkin = 'wood';
  let darkTheme = false;
  let battleStats = {
    wins: 0,
    losses: 0,
    totalCaptures: 0,
    bySize: { 5: { w: 0, l: 0 }, 9: { w: 0, l: 0 }, 13: { w: 0, l: 0 }, 19: { w: 0, l: 0 } },
  };

  // 冲段 SGF 题库状态
  let proCat = 'all';
  let customProPuzzles = [];
  let proList = PRO_PUZZLES.slice();
  let proIdx = 0;
  let proNode = null;
  let proLocked = false;
  let proSolved = new Set();
  let proWrongBook = new Set();
  let proElapsedSec = 0;
  let proTimerHandle = null;

  // 比赛读秒状态
  let tourneySeconds = 30;
  let tourneyPeriods = 3;
  let tourneyHandle = null;
  const DEFAULT_KATAGO_HOST =
    typeof window !== 'undefined' && window.location.hostname ? window.location.hostname : '10.88.12.151';
  let katagoEndpoint = `http://${DEFAULT_KATAGO_HOST}:8899`;

  function normalizeKatagoUrl(raw) {
    const val = (raw || '').trim();
    if (!val) return `http://${DEFAULT_KATAGO_HOST}:8899`;
    if (/^https?:\/\//i.test(val)) return val.replace(/\/+$/, '');
    return val.includes(':') ? `http://${val}` : `http://${val}:8899`;
  }

  // 实战状态
  let battleTurn = BLACK;
  let battleOpponent = 'ai'; // 'ai' | 'local'
  let playerColor = BLACK; // BLACK | WHITE
  let aiDifficulty = 'medium'; // 'easy' | 'medium' | 'hard'
  let handicapCount = 0;
  let battleOver = false;
  let consecutivePasses = 0;
  let battleSnapshots = [];
  let initialBattleBoard = null;
  let fullBattleMoves = [];
  let replayIndex = 0;

  // 交互与动画
  let hoverPos = null;
  let cursorPos = null; // 键盘/遥控器光标
  let keyboardActive = false;
  let pendingConfirm = null; // 大棋盘二次确认预览点
  let particles = [];
  let floatingTexts = [];
  let confettis = [];
  let stonePop = null;
  let canvasSize = 500;
  let dpr = 1;

  // 读取本地存档
  try {
    const saved = JSON.parse(localStorage.getItem('weiqi_dojo_solved') || '[]');
    solvedLevels = new Set(saved);
    playerXp = Number(localStorage.getItem('weiqi_dojo_xp') || '0') || 0;
    proSolved = new Set(JSON.parse(localStorage.getItem('weiqi_dojo_pro_solved') || '[]'));
    proWrongBook = new Set(JSON.parse(localStorage.getItem('weiqi_dojo_pro_wrong') || '[]'));
    customProPuzzles = JSON.parse(localStorage.getItem('weiqi_dojo_custom_sgf') || '[]');
    darkTheme = localStorage.getItem('weiqi_dojo_theme') === 'dark';
    const st = JSON.parse(localStorage.getItem('weiqi_dojo_stats') || 'null');
    if (st && typeof st.wins === 'number') battleStats = st;
    const savedKg = localStorage.getItem('weiqi_dojo_katago_url');
    if (savedKg) katagoEndpoint = normalizeKatagoUrl(savedKg);
  } catch (_) {}
  if (katagoUrlInput) katagoUrlInput.value = katagoEndpoint;

  function applyTheme() {
    document.body.classList.toggle('dark-theme', darkTheme);
    if (themeBtn) themeBtn.textContent = darkTheme ? '☀️' : '🌙';
  }

  function savePrefs() {
    try {
      const prefs = {
        mode,
        currentLevelIdx,
        proCat,
        proIdx,
        currentSkin,
        battleOpponent,
        playerColor,
        aiDifficulty,
        handicapCount,
        muted: Audio.isMuted(),
        voice: toggleVoice ? toggleVoice.checked : true,
        bgm: toggleBgm ? toggleBgm.checked : true,
        liberties: toggleLiberties ? toggleLiberties.checked : true,
        territory: toggleTerritory ? toggleTerritory.checked : false,
        moves: toggleMoves ? toggleMoves.checked : false,
        confirm: toggleConfirm ? toggleConfirm.checked : true,
      };
      localStorage.setItem('weiqi_dojo_prefs', JSON.stringify(prefs));
    } catch (_) {}
  }

  function saveBattleSnapshot() {
    try {
      if (mode === 'campaign' || mode === 'pro') return;
      const state = {
        mode,
        size: board.size,
        grid: board.grid,
        koPoint: board.koPoint,
        captures: board.captures,
        lastMove: board.lastMove,
        moveHistory: board.moveHistory,
        historyHashes: Array.from(board.historyHashes || []),
        initialGrid: initialBattleBoard ? initialBattleBoard.grid : null,
        battleTurn,
        battleOver,
        consecutivePasses,
      };
      localStorage.setItem('weiqi_dojo_battle_state', JSON.stringify(state));
    } catch (_) {}
  }

  function restorePrefsAndResume() {
    let prefs = null;
    try {
      prefs = JSON.parse(localStorage.getItem('weiqi_dojo_prefs') || 'null');
    } catch (_) {}
    if (!prefs) {
      loadLevel(0);
      return;
    }
    if (prefs.currentSkin && SKINS[prefs.currentSkin] && playerXp >= SKINS[prefs.currentSkin].unlockXp) {
      currentSkin = prefs.currentSkin;
    }
    if (prefs.battleOpponent) battleOpponent = prefs.battleOpponent;
    if (prefs.playerColor) playerColor = prefs.playerColor;
    if (prefs.aiDifficulty) aiDifficulty = prefs.aiDifficulty;
    if (typeof prefs.handicapCount === 'number') handicapCount = prefs.handicapCount;

    // 同步设置弹窗 UI 控件状态
    oppBtns.forEach((b) => b.classList.toggle('active', b.dataset.opp === battleOpponent));
    aiLevelSwitch?.classList.toggle('hidden', battleOpponent !== 'ai');
    colorSwitch?.classList.toggle('hidden', battleOpponent !== 'ai');
    colBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.col) === playerColor));
    aiLvBtns.forEach((b) => b.classList.toggle('active', b.dataset.lv === aiDifficulty));
    hcpBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.hcp) === handicapCount));
    renderSkinButtons();

    if (typeof prefs.muted === 'boolean') {
      Audio.setMuted(prefs.muted);
      muteBtn.textContent = prefs.muted ? '🔇' : '🔊';
    }
    if (toggleVoice && typeof prefs.voice === 'boolean') {
      toggleVoice.checked = prefs.voice;
      Audio.setVoiceEnabled(prefs.voice);
    }
    if (toggleBgm && typeof prefs.bgm === 'boolean') {
      toggleBgm.checked = prefs.bgm;
      Audio.setBgmEnabled(prefs.bgm);
    }
    if (toggleLiberties && typeof prefs.liberties === 'boolean') toggleLiberties.checked = prefs.liberties;
    if (toggleTerritory && typeof prefs.territory === 'boolean') toggleTerritory.checked = prefs.territory;
    if (toggleMoves && typeof prefs.moves === 'boolean') toggleMoves.checked = prefs.moves;
    if (toggleConfirm && typeof prefs.confirm === 'boolean') toggleConfirm.checked = prefs.confirm;

    if (typeof prefs.currentLevelIdx === 'number' && prefs.currentLevelIdx >= 0 && prefs.currentLevelIdx < LEVELS.length) {
      currentLevelIdx = prefs.currentLevelIdx;
    }
    if (prefs.proCat) proCat = prefs.proCat;

    const targetMode = prefs.mode || 'campaign';
    if (targetMode === 'campaign') {
      switchMode('campaign');
      return;
    }
    if (targetMode === 'pro') {
      switchMode('pro');
      if (typeof prefs.proIdx === 'number' && prefs.proIdx > 0 && prefs.proIdx < proList.length) {
        loadProPuzzle(prefs.proIdx);
      }
      return;
    }

    // 尝试恢复未完实战残局
    let savedBattle = null;
    try {
      savedBattle = JSON.parse(localStorage.getItem('weiqi_dojo_battle_state') || 'null');
    } catch (_) {}
    if (savedBattle && savedBattle.mode === targetMode && savedBattle.grid && !savedBattle.battleOver && savedBattle.moveHistory && savedBattle.moveHistory.length > 0) {
      mode = targetMode;
      modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      campaignPanel.classList.add('hidden');
      proPanel.classList.add('hidden');
      battlePanel.classList.remove('hidden');

      board = new GoBoard(savedBattle.size);
      board.grid = savedBattle.grid;
      board.koPoint = savedBattle.koPoint || null;
      board.captures = savedBattle.captures || { [BLACK]: 0, [WHITE]: 0 };
      board.lastMove = savedBattle.lastMove || null;
      board.moveHistory = savedBattle.moveHistory || [];
      board.historyHashes = new Set(savedBattle.historyHashes || [board.getBoardHash()]);

      initialBattleBoard = new GoBoard(savedBattle.size);
      if (savedBattle.initialGrid) initialBattleBoard.grid = savedBattle.initialGrid;
      battleTurn = savedBattle.battleTurn || playerColor;
      battleOver = false;
      consecutivePasses = savedBattle.consecutivePasses || 0;
      battleSnapshots = [];
      replayBarEl.classList.add('hidden');
      handicapSwitch.classList.toggle('hidden', board.size < 9);
      renderBattleHeader(board.size);
      updateBattleStats();
      turnBanner.textContent = battleTurn === BLACK ? '已恢复上次对局 · 轮到黑棋' : '已恢复上次对局 · 轮到白棋';
      if (battleOpponent === 'ai' && battleTurn !== playerColor) {
        triggerAIMove(sessionToken);
      }
    } else {
      switchMode(targetMode);
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem('weiqi_dojo_solved', JSON.stringify(Array.from(solvedLevels)));
      localStorage.setItem('weiqi_dojo_xp', String(playerXp));
      localStorage.setItem('weiqi_dojo_pro_solved', JSON.stringify(Array.from(proSolved)));
      localStorage.setItem('weiqi_dojo_pro_wrong', JSON.stringify(Array.from(proWrongBook)));
      localStorage.setItem('weiqi_dojo_custom_sgf', JSON.stringify(customProPuzzles));
      localStorage.setItem('weiqi_dojo_theme', darkTheme ? 'dark' : 'light');
      localStorage.setItem('weiqi_dojo_stats', JSON.stringify(battleStats));
      localStorage.setItem('weiqi_dojo_katago_url', katagoEndpoint);
    } catch (_) {}
  }

  function getRankInfo(xp) {
    let idx = 0;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) idx = i;
    }
    const cur = RANKS[idx];
    const next = RANKS[idx + 1] || null;
    const pct = next
      ? Math.min(100, Math.round(((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100))
      : 100;
    return { idx, cur, next, pct };
  }

  function renderRankUI() {
    const info = getRankInfo(playerXp);
    rankIconEl.textContent = info.cur.icon;
    rankNameEl.textContent = info.cur.name;
    xpFillEl.style.width = `${info.pct}%`;
    xpTextEl.textContent = `${playerXp} XP`;
    renderSkinButtons();
  }

  function renderSkinButtons() {
    skinBtns.forEach((btn) => {
      const sk = SKINS[btn.dataset.skin];
      const unlocked = playerXp >= sk.unlockXp;
      btn.classList.toggle('locked', !unlocked);
      btn.classList.toggle('active', btn.dataset.skin === currentSkin);
      btn.title = unlocked ? sk.name : `达到 ${sk.unlockXp} XP 解锁「${sk.name}」`;
    });
  }

  function spawnFloatingText(r, c, text) {
    const { pad, cell } = getBoardMetrics();
    floatingTexts.push({
      x: pad + c * cell,
      y: pad + r * cell - cell * 0.2,
      text,
      life: 1,
    });
  }

  function awardXp(amount, reasonText) {
    const oldRank = getRankInfo(playerXp).idx;
    playerXp += amount;
    saveProgress();
    renderRankUI();
    const newRank = getRankInfo(playerXp);
    if (newRank.idx > oldRank) {
      showCongrats(
        newRank.cur.icon,
        `恭喜晋升「${newRank.cur.name}」！`,
        reasonText || '你的棋艺越来越棒啦，继续向更高段位冲刺吧！',
        `+${amount} 成长经验 · 当前 ${playerXp} XP`
      );
    }
  }

  function showCongrats(icon, title, desc, rewardText) {
    congratsBadgeEl.textContent = icon;
    congratsTitleEl.textContent = title;
    congratsDescEl.textContent = desc;
    congratsRewardEl.textContent = rewardText;
    congratsModal.classList.remove('hidden');
    launchConfetti();
    Audio.playWin();
    Audio.speak(`${title} ${desc}`);
  }

  function launchConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    confettiCanvas.classList.remove('hidden');
    confettis = [];
    const colors = ['#c43c35', '#f59e0b', '#2e7d4f', '#3b82f6', '#ec4899'];
    for (let i = 0; i < 90; i++) {
      confettis.push({
        x: Math.random() * confettiCanvas.width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 4,
        vy: 2.5 + Math.random() * 4,
        w: 7 + Math.random() * 6,
        h: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
      });
    }
  }

  // ==================== 几何与高清适配 ====================

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    canvasSize = Math.max(260, Math.floor(rect.width));
    canvas.width = Math.floor(canvasSize * dpr);
    canvas.height = Math.floor(canvasSize * dpr);
  }

  function getBoardMetrics() {
    const n = board.size;
    const pad = canvasSize * (n >= 19 ? 0.068 : n >= 9 ? 0.085 : 0.11);
    const span = canvasSize - pad * 2;
    const cell = span / (n - 1);
    return { n, pad, span, cell };
  }

  function screenToGrid(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { n, pad, cell } = getBoardMetrics();
    const c = Math.round((x - pad) / cell);
    const r = Math.round((y - pad) / cell);
    if (r < 0 || r >= n || c < 0 || c >= n) return null;
    const gx = pad + c * cell;
    const gy = pad + r * cell;
    const dist = Math.hypot(x - gx, y - gy);
    if (dist > cell * 0.46) return null;
    return { r, c };
  }

  // ==================== 粒子与反馈 ====================

  function spawnCaptureParticles(stones, color) {
    const { pad, cell } = getBoardMetrics();
    for (const [r, c] of stones) {
      const x = pad + c * cell;
      const y = pad + r * cell;
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
        const spd = 1.4 + Math.random() * 2.6;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          r: 2.5 + Math.random() * 3,
          color: color === WHITE ? '#ffffff' : '#2b2620',
        });
      }
    }
  }

  function showFeedback(el, type, text) {
    el.className = `feedback-box ${type}`;
    el.textContent = text;
    el.classList.remove('hidden');
  }

  function hideFeedback(el) {
    el.classList.add('hidden');
  }

  function setCoachMessage(mood, text) {
    coachBoxEl.className = `coach-box ${mood === 'warn' ? 'warn' : mood === 'great' ? 'great' : ''}`;
    coachTextEl.textContent = text;
  }

  // ==================== 模式切换与初始化 ====================

  function stopAllTimers() {
    if (proTimerHandle) {
      clearInterval(proTimerHandle);
      proTimerHandle = null;
    }
    if (tourneyHandle) {
      clearInterval(tourneyHandle);
      tourneyHandle = null;
    }
  }

  function switchMode(newMode) {
    mode = newMode;
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    hoverPos = null;
    hintPoint = null;
    wrongPulsePoint = null;
    stopAllTimers();

    if (mode === 'campaign') {
      campaignPanel.classList.remove('hidden');
      proPanel.classList.add('hidden');
      battlePanel.classList.add('hidden');
      loadLevel(currentLevelIdx);
    } else if (mode === 'pro') {
      campaignPanel.classList.add('hidden');
      proPanel.classList.remove('hidden');
      battlePanel.classList.add('hidden');
      filterProPuzzles(proCat);
    } else {
      campaignPanel.classList.add('hidden');
      proPanel.classList.add('hidden');
      battlePanel.classList.remove('hidden');
      const sz = mode === 'capture5' ? 5 : mode === 'battle9' ? 9 : mode === 'battle13' ? 13 : 19;
      startBattle(sz);
    }
  }

  // ==================== 🏆 冲段 SGF 题库逻辑 ====================

  function getAllProPuzzles() {
    return PRO_PUZZLES.concat(customProPuzzles);
  }

  function filterProPuzzles(cat) {
    proCat = cat;
    const allP = getAllProPuzzles();
    if (cat === 'all') proList = allP.slice();
    else if (cat === 'wrong') proList = allP.filter((p) => proWrongBook.has(p.id));
    else proList = allP.filter((p) => p.category === cat);

    if (wrongCountEl) wrongCountEl.textContent = String(proWrongBook.size);
    proFiltersEl.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === cat);
    });

    if (proList.length === 0) {
      proIdx = 0;
      proDotsEl.innerHTML = '';
      proTitleEl.textContent = cat === 'wrong' ? '错题本空空如也！' : '暂无题目';
      proGoalEl.textContent = cat === 'wrong' ? '太棒了，目前没有做错的题！去挑战更多死活和定式吧。' : '';
      proLocked = true;
      hideFeedback(proFeedbackEl);
      return;
    }
    loadProPuzzle(0);
  }

  function renderProDots() {
    proDotsEl.innerHTML = '';
    proList.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = 'level-dot';
      if (idx === proIdx) btn.classList.add('active');
      if (proSolved.has(p.id)) btn.classList.add('solved');
      btn.textContent = idx + 1;
      btn.title = p.title;
      btn.addEventListener('click', () => loadProPuzzle(idx));
      proDotsEl.appendChild(btn);
    });
  }

  function loadProPuzzle(idx) {
    sessionToken++;
    stopAllTimers();
    proIdx = idx;
    const p = proList[idx];
    const parsed = parseSGF(p.sgf);
    board = new GoBoard(parsed.size);
    for (const [r, c, col] of parsed.setupStones) board.grid[r][c] = col;
    board.historyHashes = new Set([board.getBoardHash()]);
    proNode = parsed.root;
    proLocked = false;
    pendingConfirm = null;
    cursorPos = { r: Math.floor(parsed.size / 2), c: Math.floor(parsed.size / 2) };

    proRankBadgeEl.textContent = `${p.rank} · ${p.category}`;
    proTitleEl.textContent = p.title;
    proGoalEl.textContent = p.goal;
    turnBanner.textContent = '冲段计算 · 请在脑中算清变化再落子';
    btnProNext.classList.add('hidden');
    hideFeedback(proFeedbackEl);
    renderProDots();

    proElapsedSec = 0;
    proTimerEl.textContent = '⏱️ 00:00';
    proTimerHandle = setInterval(() => {
      if (proLocked) return;
      proElapsedSec++;
      const mm = String(Math.floor(proElapsedSec / 60)).padStart(2, '0');
      const ss = String(proElapsedSec % 60).padStart(2, '0');
      proTimerEl.textContent = `⏱️ ${mm}:${ss}`;
    }, 1000);
  }

  function handleProMove(r, c) {
    if (proLocked || !proNode) return;
    const p = proList[proIdx];
    const res = board.playMove(r, c, BLACK);
    if (!res.legal) {
      Audio.playError();
      showFeedback(proFeedbackEl, 'error', res.reason);
      Audio.speak(formatRuleVoice(res.reason));
      return;
    }

    stonePop = { r, c, t: 1 };
    Audio.playPlaceStone();
    if (res.captured.length > 0) {
      Audio.playCapture(res.captured.length);
      spawnCaptureParticles(res.captured, WHITE);
    }

    // 在当前 SGF 节点的子分支中查找匹配的 B[...] 着手
    const coord = String.fromCharCode(97 + c) + String.fromCharCode(97 + r);
    const matched = (proNode.children || []).find((ch) => ch.props.B && ch.props.B[0] === coord);

    if (!matched) {
      // 未收录分支 -> 判错并加入错题本
      proLocked = true;
      proWrongBook.add(p.id);
      if (wrongCountEl) wrongCountEl.textContent = String(proWrongBook.size);
      saveProgress();
      Audio.playError();
      showFeedback(proFeedbackEl, 'error', '这手棋不是正解哦（已自动加入“错题本”），点击“重做此题”再算一遍！');
      return;
    }

    const comment = matched.props.C ? matched.props.C[0] : '';
    if (comment.startsWith('WRONG')) {
      proLocked = true;
      proWrongBook.add(p.id);
      if (wrongCountEl) wrongCountEl.textContent = String(proWrongBook.size);
      saveProgress();
      Audio.playError();
      showFeedback(proFeedbackEl, 'error', `${comment.replace(/^WRONG\s*/, '')}（已收入错题本）`);
      return;
    }

    if (comment.startsWith('RIGHT') || !matched.children || matched.children.length === 0) {
      proLocked = true;
      stopAllTimers();
      const first = !proSolved.has(p.id);
      proSolved.add(p.id);
      proWrongBook.delete(p.id);
      if (wrongCountEl) wrongCountEl.textContent = String(proWrongBook.size);
      const gained = first ? 80 : 20;
      saveProgress();
      renderProDots();
      Audio.playWin();
      const cleanMsg = comment.replace(/^RIGHT\s*/, '') || '计算精准，挑战成功！';
      showFeedback(proFeedbackEl, 'success', `${cleanMsg}（+${gained} XP · 用时 ${proElapsedSec}s）`);
      awardXp(gained, `你攻克了冲段难题「${p.title}」！`);
      if (proIdx < proList.length - 1) btnProNext.classList.remove('hidden');
      return;
    }

    // 正解还有后续白棋应手
    proNode = matched;
    const whiteReply = (proNode.children || []).find((ch) => ch.props.W);
    if (whiteReply) {
      proLocked = true;
      const token = sessionToken;
      const wCoord = whiteReply.props.W[0];
      const wc = wCoord.charCodeAt(0) - 97;
      const wr = wCoord.charCodeAt(1) - 97;
      showFeedback(proFeedbackEl, 'info', '好棋！看看对手如何应手…');
      setTimeout(() => {
        if (token !== sessionToken) return;
        const wRes = board.playMove(wr, wc, WHITE);
        stonePop = { r: wr, c: wc, t: 1 };
        Audio.playPlaceStone();
        if (wRes.captured && wRes.captured.length > 0) {
          Audio.playCapture(wRes.captured.length);
          spawnCaptureParticles(wRes.captured, BLACK);
        }
        proNode = whiteReply;
        proLocked = false;
        showFeedback(proFeedbackEl, 'info', '请继续计算下一手！');
      }, 360);
    }
  }

  function renderLevelDots() {
    levelDotsEl.innerHTML = '';
    LEVELS.forEach((lv, idx) => {
      const btn = document.createElement('button');
      btn.className = 'level-dot';
      if (idx === currentLevelIdx) btn.classList.add('active');
      if (solvedLevels.has(lv.id)) btn.classList.add('solved');
      btn.textContent = idx + 1;
      btn.title = lv.title;
      btn.addEventListener('click', () => loadLevel(idx));
      levelDotsEl.appendChild(btn);
    });
  }

  function loadLevel(idx) {
    sessionToken++;
    currentLevelIdx = idx;
    const lv = LEVELS[idx];
    board = new GoBoard(lv.size);
    for (const [r, c, color] of lv.stones) {
      board.grid[r][c] = color;
    }
    levelStepIdx = 0;
    levelLocked = false;
    levelMistakeMade = false;
    hintPoint = null;
    wrongPulsePoint = null;
    pendingConfirm = null;
    cursorPos = { r: Math.floor(lv.size / 2), c: Math.floor(lv.size / 2) };

    levelBadgeEl.textContent = lv.badge;
    levelTitleEl.textContent = lv.title;
    levelGoalEl.textContent = lv.goal;
    levelTipEl.textContent = lv.tip;
    turnBanner.textContent = '教学闯关 · 你执黑棋先行';
    btnNext.classList.add('hidden');
    hideFeedback(feedbackBoxEl);
    renderLevelDots();
  }

  function renderBattleHeader(size) {
    if (size === 5) {
      battleBadgeEl.textContent = '5×5 吃子战';
      battleTitleEl.textContent = '先提 3 子获胜';
      battleDescEl.textContent = '适合刚学会“气”和“打吃”的新手，节奏极快！';
      territorySummaryEl.classList.add('hidden');
      setCoachMessage('normal', '黑棋先走！试着把白棋赶到边上或角落，让它只剩 1 口气！');
    } else if (size === 9) {
      battleBadgeEl.textContent = '9×9 完整对局';
      battleTitleEl.textContent = '围空与数子对战';
      battleDescEl.textContent = '占角、连片、围出更大的地盘。双方连续停一手后自动数子结算。';
      territorySummaryEl.classList.remove('hidden');
      setCoachMessage('normal', '开局口诀：“金角银边草肚皮”，先去占一个角上的三线或四线吧！');
    } else if (size === 13) {
      battleBadgeEl.textContent = '13×13 进阶局';
      battleTitleEl.textContent = '中盘大局观实战';
      battleDescEl.textContent = '介于 9 路与 19 路之间的黄金过渡棋盘，练习三线/四线占角与分投。';
      territorySummaryEl.classList.remove('hidden');
      setCoachMessage('normal', '13 路棋盘很大，先在四个角星位附近落子，不要挤在一起哦！');
    } else {
      battleBadgeEl.textContent = '19×19 标准局';
      battleTitleEl.textContent = '正式标准大棋盘';
      battleDescEl.textContent = '361 个交叉点的完整围棋战场，与职业比赛相同规格！';
      territorySummaryEl.classList.remove('hidden');
      setCoachMessage('normal', '欢迎来到 19×19 标准战场！开局先占四角星位或小目，展开大局吧！');
    }
  }

  function startBattle(size) {
    sessionToken++;
    const token = sessionToken;
    board = new GoBoard(size);
    battleTurn = BLACK;
    battleOver = false;
    consecutivePasses = 0;
    battleSnapshots = [];
    hintPoint = null;
    pendingConfirm = null;
    replayBarEl.classList.add('hidden');
    cursorPos = { r: Math.floor(size / 2), c: Math.floor(size / 2) };
    hideFeedback(battleFeedbackEl);

    // 让子棋开局摆子（9/13/19 路生效）
    const activeHandicap = size >= 9 ? handicapCount : 0;
    handicapSwitch.classList.toggle('hidden', size < 9);
    if (activeHandicap >= 2) {
      const starCoords =
        size === 9
          ? [[2, 6], [6, 2], [6, 6], [2, 2]]
          : size === 13
          ? [[3, 9], [9, 3], [9, 9], [3, 3]]
          : [[3, 15], [15, 3], [15, 15], [3, 3]];
      for (let i = 0; i < Math.min(activeHandicap, starCoords.length); i++) {
        const [hr, hc] = starCoords[i];
        board.grid[hr][hc] = BLACK;
      }
      board.historyHashes = new Set([board.getBoardHash()]);
      battleTurn = WHITE; // 让子棋由白棋先行
    }

    initialBattleBoard = board.clone();
    fullBattleMoves = [];
    renderBattleHeader(size);
    updateBattleStats();
    if (battleOpponent === 'ai') {
      const aiColor = playerColor === BLACK ? WHITE : BLACK;
      // 让子棋：白棋先行；平下：黑棋先行
      if (battleTurn === aiColor) {
        triggerAIMove(token);
      } else {
        turnBanner.textContent = playerColor === BLACK ? '轮到黑棋落子（你）' : '轮到白棋落子（你）';
      }
    } else {
      turnBanner.textContent = battleTurn === BLACK ? '轮到黑棋落子' : '轮到白棋落子';
    }
  }

  function updateBattleMetaText() {
    if (!battleMetaText) return;
    const oppStr =
      battleOpponent === 'local'
        ? '👥 双人同屏'
        : aiDifficulty === 'katago'
        ? '👑 KataGo 教练'
        : aiDifficulty === 'hard'
        ? '🔥 高手 AI'
        : aiDifficulty === 'medium'
        ? '⚡ 进阶 AI'
        : '🌱 入门 AI';
    const colStr = battleOpponent === 'ai' ? (playerColor === BLACK ? ' · 我执黑' : ' · 我执白') : '';
    const hcpStr = board.size >= 9 && handicapCount >= 2 ? `让${handicapCount}子` : '平下';
    const tourneyStr = toggleTourney && toggleTourney.checked ? ' · ⏱️ 比赛模式' : '';
    battleMetaText.textContent = `${oppStr}${colStr} · ${hcpStr}${tourneyStr}`;
  }

  function updateBattleStats() {
    blackCapturesEl.textContent = board.captures[BLACK];
    whiteCapturesEl.textContent = board.captures[WHITE];
    if (labelBlackSide && labelWhiteSide) {
      if (battleOpponent === 'local') {
        labelBlackSide.textContent = '黑棋（先手）';
        labelWhiteSide.textContent = '白棋（后手）';
      } else {
        labelBlackSide.textContent = playerColor === BLACK ? '黑棋（你）' : '黑棋（AI）';
        labelWhiteSide.textContent = playerColor === WHITE ? '白棋（你）' : '白棋（AI）';
      }
    }
    updateBattleMetaText();
    if (board.size >= 9) {
      const est = board.estimateTerritory();
      scoreBlackEl.textContent = est.blackScore;
      scoreWhiteEl.textContent = est.whiteScore;
    }
    saveBattleSnapshot();
  }

  // ==================== 落子处理 ====================

  function handleBoardClick(r, c, skipConfirm = false) {
    if (!skipConfirm && board.size >= 13 && toggleConfirm.checked && !levelLocked && !proLocked && !battleOver) {
      if (board.grid[r][c] === EMPTY) {
        if (!pendingConfirm || pendingConfirm.r !== r || pendingConfirm.c !== c) {
          pendingConfirm = { r, c };
          return;
        }
      }
    }
    pendingConfirm = null;
    if (mode === 'campaign') {
      handleCampaignMove(r, c);
    } else if (mode === 'pro') {
      handleProMove(r, c);
    } else {
      handleBattleMove(r, c);
    }
  }

  function formatRuleVoice(reason) {
    if (!reason) return '这里不能下哦，换个位置试试吧！';
    if (reason.includes('已有棋子')) return '这里已经有棋子啦，换个空位试试吧！';
    if (reason.includes('无气')) return '不能往这里下哦，放下去自己就没有气啦！';
    if (reason.includes('打劫')) return '这里正在打劫，需要先去别的地方下一手哦！';
    if (reason.includes('全局同型')) return '不能重复回到一模一样的棋盘局面哦，换个地方下吧！';
    return reason;
  }

  function handleCampaignMove(r, c) {
    if (levelLocked) return;
    const lv = LEVELS[currentLevelIdx];
    const step = lv.steps[levelStepIdx];

    const check = board.checkMove(r, c, BLACK);
    if (!check.legal) {
      Audio.playError();
      showFeedback(feedbackBoxEl, 'error', check.reason);
      Audio.speak(formatRuleVoice(check.reason));
      return;
    }

    const isExpected = step.expect.some(([er, ec]) => er === r && ec === c);

    if (isExpected) {
      const res = board.playMove(r, c, BLACK);
      stonePop = { r, c, t: 1 };
      hintPoint = null;
      Audio.playPlaceStone();
      if (res.captured.length > 0) {
        Audio.playCapture(res.captured.length);
        spawnCaptureParticles(res.captured, WHITE);
        if (res.captured.length >= 2) {
          spawnFloatingText(r, c, `漂亮！+${res.captured.length} 子！`);
        }
      }

      if (step.aiReply) {
        levelLocked = true;
        const token = sessionToken;
        showFeedback(feedbackBoxEl, 'info', '好棋！看看对手如何应对…');
        setTimeout(() => {
          if (token !== sessionToken) return;
          const [ar, ac] = step.aiReply;
          const aiRes = board.playMove(ar, ac, WHITE);
          stonePop = { r: ar, c: ac, t: 1 };
          Audio.playPlaceStone();
          if (aiRes.captured && aiRes.captured.length > 0) {
            spawnCaptureParticles(aiRes.captured, BLACK);
          }
          levelStepIdx++;
          levelLocked = false;
          showFeedback(feedbackBoxEl, 'info', step.hintAfterReply || '请继续你的下一手！');
        }, 420);
      } else {
        // 通关！
        levelLocked = true;
        const firstClear = !solvedLevels.has(lv.id);
        solvedLevels.add(lv.id);
        let gained = firstClear ? 60 : 15;
        if (!levelMistakeMade) {
          campaignStreak++;
          if (campaignStreak >= 2) gained += 10;
        } else {
          campaignStreak = 0;
        }
        if (campaignStreak >= 2) {
          streakBadgeEl.textContent = `🔥 连胜 ×${campaignStreak}`;
          streakBadgeEl.classList.remove('hidden');
        } else {
          streakBadgeEl.classList.add('hidden');
        }
        Audio.playWin();
        showFeedback(feedbackBoxEl, 'success', `${step.winMsg}（+${gained} XP）`);
        Audio.speak(step.winMsg, `l${currentLevelIdx + 1}_win`);
        turnBanner.textContent = '🎉 本关已通关！';
        renderLevelDots();

        const prevRank = getRankInfo(playerXp).idx;
        awardXp(gained, `你通关了「${lv.title}」，离围棋高手又近了一步！`);
        const curRank = getRankInfo(playerXp).idx;

        if (solvedLevels.size === LEVELS.length && firstClear && curRank === prevRank) {
          showCongrats(
            '🏆',
            `恭喜你通关全部 ${LEVELS.length} 道启蒙关卡！`,
            '你已经学会了气、粘断、双打吃、门吃、征子、做眼、假眼与打劫！快去实战模式大显身手吧！',
            `全关卡制霸 · 当前 ${playerXp} XP`
          );
        }

        if (currentLevelIdx < LEVELS.length - 1) {
          btnNext.classList.remove('hidden');
        }
      }
    } else {
      // 错步演出
      levelLocked = true;
      levelMistakeMade = true;
      campaignStreak = 0;
      streakBadgeEl.classList.add('hidden');
      const snapshot = board.clone();
      board.playMove(r, c, BLACK);
      stonePop = { r, c, t: 1 };
      Audio.playError();

      const demo = step.wrongDemo;
      const token = sessionToken;
      showFeedback(feedbackBoxEl, 'error', demo.msg);
      Audio.speak(demo.msg, `l${currentLevelIdx + 1}_wrong`);

      setTimeout(() => {
        if (token !== sessionToken) return;
        if (demo.aiReply) {
          const candidates = Array.isArray(demo.aiReply[0]) ? demo.aiReply : [demo.aiReply];
          for (const [ar, ac] of candidates) {
            if (board.checkMove(ar, ac, WHITE).legal) {
              const aiRes = board.playMove(ar, ac, WHITE);
              wrongPulsePoint = { r: ar, c: ac, t: 1 };
              Audio.playPlaceStone();
              if (aiRes.captured && aiRes.captured.length > 0) {
                Audio.playCapture(aiRes.captured.length);
                spawnCaptureParticles(aiRes.captured, BLACK);
              }
              break;
            }
          }
        }
        setTimeout(() => {
          if (token !== sessionToken) return;
          board = snapshot;
          wrongPulsePoint = null;
          levelLocked = false;
        }, 1200);
      }, 480);
    }
  }

  function handleBattleMove(r, c) {
    if (battleOver) return;
    if (battleOpponent === 'ai' && battleTurn !== playerColor) return;

    const currentColor = battleTurn;
    const snap = board.clone();
    const res = board.playMove(r, c, currentColor);
    if (!res.legal) {
      Audio.playError();
      showFeedback(battleFeedbackEl, 'error', res.reason);
      Audio.speak(formatRuleVoice(res.reason));
      return;
    }

    battleSnapshots.push(snap);
    consecutivePasses = 0;
    hintPoint = null;
    hideFeedback(battleFeedbackEl);
    stonePop = { r, c, t: 1 };
    Audio.playPlaceStone();
    if (res.captured.length > 0) {
      Audio.playCapture(res.captured.length);
      spawnCaptureParticles(res.captured, currentColor === BLACK ? WHITE : BLACK);
      if (currentColor === playerColor) {
        battleStats.totalCaptures += res.captured.length;
        saveProgress();
      }
      if (res.captured.length >= 2) {
        spawnFloatingText(r, c, `妙手！+${res.captured.length} 子！`);
      }
    }

    const comment = analyzePlayerMove(snap, board, r, c, currentColor);
    setCoachMessage(comment.mood, comment.text);
    if (comment.mood === 'warn' || comment.mood === 'great') {
      Audio.speak(comment.text);
    }
    updateBattleStats();

    if (board.size === 5 && board.captures[currentColor] >= 3) {
      const winner = currentColor === BLACK ? '黑棋' : '白棋';
      finishBattle(`🎉 恭喜！${winner}率先提掉 3 子获胜！`, currentColor === playerColor || battleOpponent === 'local');
      return;
    }

    // 双人同屏模式：直接切换轮次
    if (battleOpponent === 'local') {
      battleTurn = currentColor === BLACK ? WHITE : BLACK;
      turnBanner.textContent = battleTurn === BLACK ? '轮到黑棋落子' : '轮到白棋落子';
      return;
    }

    // 人机模式：触发 AI
    triggerAIMove(sessionToken);
  }

  function triggerAIMove(token) {
    const aiColor = playerColor === BLACK ? WHITE : BLACK;
    const aiName = aiColor === BLACK ? '黑棋' : '白棋';
    battleTurn = aiColor;
    const lvLabel =
      aiDifficulty === 'katago'
        ? 'KataGo 教练'
        : aiDifficulty === 'hard'
        ? '高手 AI'
        : aiDifficulty === 'medium'
        ? '进阶 AI'
        : '入门 AI';
    turnBanner.textContent = `${aiName}（${lvLabel}）思考中…`;
    if (tourneyHandle) {
      clearInterval(tourneyHandle);
      tourneyHandle = null;
    }

    async function runAI() {
      let aiMove = null;
      if (aiDifficulty === 'katago') {
        try {
          const resp = await fetch(`${katagoEndpoint}/move`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              size: board.size,
              color: aiColor,
              moves: board.moveHistory.map((m) => ({ r: m.r, c: m.c, color: m.color })),
            }),
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data.move) aiMove = { r: data.move[0], c: data.move[1] };
          } else {
            aiMove = pickSmartAIMove(board, aiColor, 'hard');
          }
        } catch (_) {
          aiMove = pickSmartAIMove(board, aiColor, 'hard');
        }
      } else {
        aiMove = pickSmartAIMove(board, aiColor, aiDifficulty);
      }

      if (token !== sessionToken || battleOver) return;
      if (!aiMove) {
        board.pass();
        consecutivePasses++;
        showFeedback(battleFeedbackEl, 'info', `${aiName}选择“停一手”（Pass）。`);
        if (consecutivePasses >= 2) {
          settle9x9Battle();
          return;
        }
      } else {
        consecutivePasses = 0;
        const aiRes = board.playMove(aiMove.r, aiMove.c, aiColor);
        stonePop = { r: aiMove.r, c: aiMove.c, t: 1 };
        Audio.playPlaceStone();
        if (aiRes.captured && aiRes.captured.length > 0) {
          Audio.playCapture(aiRes.captured.length);
          spawnCaptureParticles(aiRes.captured, playerColor);
          setCoachMessage('warn', `哎呀！${aiName}刚才吃掉了你 ${aiRes.captured.length} 颗子，注意保护只有 1 口气的棋块哦！`);
          Audio.speak('刚才吃掉了', 'coach_ai_captured');
        }
      }

      if (board.size === 5 && board.captures[aiColor] >= 3) {
        updateBattleStats();
        finishBattle(`${aiName}率先提掉 3 子获胜，点击“新开一局”再挑战一次！`, false);
        return;
      }

      battleTurn = playerColor;
      updateBattleStats();
      turnBanner.textContent = playerColor === BLACK ? '轮到黑棋落子（你）' : '轮到白棋落子（你）';
      if (toggleTourney && toggleTourney.checked) startTourneyClock();
    }

    setTimeout(runAI, 260);
  }

  function startTourneyClock() {
    if (tourneyHandle) clearInterval(tourneyHandle);
    if (!toggleTourney || !toggleTourney.checked || battleOver) {
      if (tourneyClockEl) tourneyClockEl.classList.add('hidden');
      return;
    }
    tourneySeconds = 30;
    tourneyClockEl.classList.remove('hidden');
    tourneyClockEl.textContent = `${tourneySeconds}s (${tourneyPeriods}次)`;
    tourneyHandle = setInterval(() => {
      if (battleOver || battleTurn !== playerColor) return;
      tourneySeconds--;
      if (tourneySeconds <= 0) {
        tourneyPeriods--;
        if (tourneyPeriods <= 0) {
          clearInterval(tourneyHandle);
          tourneyHandle = null;
          finishBattle('⏱️ 读秒用尽，本局判超时负！继续练习加快计算速度哦。', false);
          return;
        }
        tourneySeconds = 30;
        Audio.playError();
      } else if (tourneySeconds <= 5) {
        Audio.playPlaceStone();
      }
      tourneyClockEl.textContent = `${tourneySeconds}s (${tourneyPeriods}次)`;
    }, 1000);
  }

  function settle9x9Battle() {
    const est = board.estimateTerritory();
    const komi = board.size >= 19 ? 7.5 : 5.5;
    const whiteTotal = est.whiteScore + komi;
    const blackWins = est.blackScore > whiteTotal;
    const playerWins = battleOpponent === 'local' ? blackWins : playerColor === BLACK ? blackWins : !blackWins;
    const winnerText = blackWins ? '黑棋胜！' : '白棋胜！';
    const msg = `终局数子：黑 ${est.blackScore} 目 vs 白 ${whiteTotal} 目（含贴 ${komi} 目）。${winnerText}`;
    finishBattle(msg, playerWins);
  }

  function finishBattle(msg, win) {
    battleOver = true;
    stopAllTimers();
    if (tourneyClockEl) tourneyClockEl.classList.add('hidden');
    if (battleOpponent === 'ai') {
      if (win) battleStats.wins++;
      else battleStats.losses++;
      const slot = battleStats.bySize[board.size] || (battleStats.bySize[board.size] = { w: 0, l: 0 });
      if (win) slot.w++;
      else slot.l++;
      saveProgress();
    }
    fullBattleMoves = board.moveHistory.slice();
    replayIndex = fullBattleMoves.length;
    if (fullBattleMoves.length > 0) {
      replayBarEl.classList.remove('hidden');
      replayLabelEl.textContent = `复盘：第 ${replayIndex} / ${fullBattleMoves.length} 手`;
    }
    turnBanner.textContent = win ? '🎉 对局胜利' : '对局结束';
    showFeedback(battleFeedbackEl, win ? 'success' : 'info', msg);
    if (win) {
      const gained = board.size >= 9 ? 100 : 70;
      const oldRank = getRankInfo(playerXp).idx;
      awardXp(gained, `你在 ${board.size}×${board.size} 实战中战胜了白棋 AI，进步神速！`);
      if (getRankInfo(playerXp).idx === oldRank) {
        showCongrats('🎉', '太棒了！对局胜利！', msg, `+${gained} 成长经验 · 当前 ${playerXp} XP`);
      }
    }
  }

  // ==================== Canvas 绘制 ====================

  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { n, pad, span, cell } = getBoardMetrics();

    const skin = SKINS[currentSkin] || SKINS.wood;

    // 1. 棋盘底色（随皮肤切换）
    const bgGrad = ctx.createLinearGradient(0, 0, canvasSize, canvasSize);
    bgGrad.addColorStop(0, skin.bgTop);
    bgGrad.addColorStop(1, skin.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    ctx.strokeStyle = skin.grain;
    ctx.lineWidth = 1;
    for (let y = 8; y < canvasSize; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(canvasSize * 0.3, y + 3, canvasSize * 0.7, y - 3, canvasSize, y);
      ctx.stroke();
    }

    // 皮肤专属氛围装饰（竹林竹叶 / 星空星辰）
    if (currentSkin === 'bamboo') {
      ctx.save();
      ctx.fillStyle = 'rgba(35, 61, 24, 0.12)';
      const corners = [[18, 22, 0.3], [canvasSize - 22, canvasSize - 18, -2.6]];
      for (const [bx, by, rot] of corners) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot);
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(k * 9, k * 3, 12, 3.2, 0.4 * k, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (currentSkin === 'space') {
      ctx.save();
      for (let s = 0; s < 26; s++) {
        const sx = ((s * 97 + 31) % 100) / 100 * canvasSize;
        const sy = ((s * 61 + 17) % 100) / 100 * canvasSize;
        const tw = 0.25 + 0.45 * Math.abs(Math.sin(now * 0.002 + s));
        ctx.fillStyle = `rgba(253, 224, 71, ${tw})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 3) * 0.6 + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. 势力热力图
    if (toggleTerritory.checked) {
      const est = board.estimateTerritory();
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const v = est.map[r][c];
          if (Math.abs(v) < 0.3) continue;
          const x = pad + c * cell;
          const y = pad + r * cell;
          const alpha = Math.min(0.32, Math.abs(v) * 0.25);
          ctx.fillStyle = v > 0 ? `rgba(25, 25, 25, ${alpha})` : `rgba(255, 255, 255, ${alpha + 0.08})`;
          const box = cell * 0.72;
          ctx.fillRect(x - box / 2, y - box / 2, box, box);
        }
      }
    }

    // 3. 棋盘网格线
    ctx.strokeStyle = skin.line;
    ctx.lineWidth = 1.25;
    for (let i = 0; i < n; i++) {
      const pos = pad + i * cell;
      ctx.beginPath();
      ctx.moveTo(pad, pos);
      ctx.lineTo(pad + span, pos);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pos, pad);
      ctx.lineTo(pos, pad + span);
      ctx.stroke();
    }

    ctx.lineWidth = 2.2;
    ctx.strokeRect(pad, pad, span, span);

    // 坐标
    const letters = 'ABCDEFGHJKLMNOPQRST';
    ctx.fillStyle = skin.coord;
    ctx.font = `600 ${n >= 19 ? 9 : n >= 13 ? 10 : 11}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const pos = pad + i * cell;
      ctx.fillText(letters[i], pos, pad - Math.min(13, pad * 0.45));
      ctx.fillText(String(n - i), pad - Math.min(15, pad * 0.48), pos);
    }

    // 星位
    const stars =
      n === 19
        ? [[3, 3], [3, 9], [3, 15], [9, 3], [9, 9], [9, 15], [15, 3], [15, 9], [15, 15]]
        : n === 13
        ? [[3, 3], [3, 6], [3, 9], [6, 3], [6, 6], [6, 9], [9, 3], [9, 6], [9, 9]]
        : n === 9
        ? [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6]]
        : n === 7
        ? [[3, 3]]
        : [[2, 2]];
    ctx.fillStyle = skin.star;
    for (const [sr, sc] of stars) {
      ctx.beginPath();
      ctx.arc(pad + sc * cell, pad + sr * cell, n >= 19 ? 2.4 : n >= 13 ? 2.8 : 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 打劫禁着点标记
    if (board.koPoint) {
      const kx = pad + board.koPoint.c * cell;
      const ky = pad + board.koPoint.r * cell;
      const sz = cell * 0.34;
      ctx.strokeStyle = '#c43c35';
      ctx.lineWidth = 2;
      ctx.strokeRect(kx - sz / 2, ky - sz / 2, sz, sz);
    }

    // 4. 教学 / 小老师推荐提示点
    if (hintPoint) {
      const hx = pad + hintPoint.c * cell;
      const hy = pad + hintPoint.r * cell;
      const pulse = 0.65 + 0.35 * Math.sin(now * 0.008);
      ctx.strokeStyle = `rgba(46, 125, 79, ${pulse})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(hx, hy, cell * 0.38, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. 悬停预落子预览
    const previewColor = mode === 'campaign' ? BLACK : battleTurn;
    if (hoverPos && !levelLocked && !battleOver && board.grid[hoverPos.r][hoverPos.c] === EMPTY) {
      const check = board.checkMove(hoverPos.r, hoverPos.c, previewColor);
      if (check.legal) {
        const px = pad + hoverPos.c * cell;
        const py = pad + hoverPos.r * cell;
        ctx.save();
        ctx.globalAlpha = 0.42;
        drawStone(px, py, cell * 0.43, previewColor);
        ctx.restore();
      }
    }

    // 计算手数映射（若开启显示手数）
    const moveNumMap = new Map();
    if (toggleMoves.checked) {
      board.moveHistory.forEach((m, idx) => {
        moveNumMap.set(`${m.r},${m.c}`, idx + 1);
      });
    }

    // 6. 绘制棋子
    const groups = board.getAllGroups();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const val = board.grid[r][c];
        if (val === EMPTY) continue;

        let scale = 1;
        if (stonePop && stonePop.r === r && stonePop.c === c) {
          scale = 1 + 0.12 * Math.sin(stonePop.t * Math.PI);
          stonePop.t = Math.max(0, stonePop.t - 0.08);
          if (stonePop.t === 0) stonePop = null;
        }

        const x = pad + c * cell;
        const y = pad + r * cell;
        const radius = cell * 0.44 * scale;
        drawStone(x, y, radius, val);

        const moveNum = toggleMoves.checked ? moveNumMap.get(`${r},${c}`) : null;
        if (moveNum) {
          ctx.fillStyle = val === BLACK ? '#f8fafc' : '#1e293b';
          ctx.font = `bold ${Math.max(8, Math.floor(radius * 0.85))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(moveNum), x, y + 0.5);
        } else if (board.lastMove && board.lastMove.r === r && board.lastMove.c === c) {
          ctx.strokeStyle = val === BLACK ? '#ffd166' : '#c43c35';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, radius * 0.34, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // 7. 实时“气”数显示
    if (toggleLiberties.checked) {
      const pulse = 0.55 + 0.45 * Math.sin(now * 0.01);
      for (const g of groups) {
        const [sr, sc] = g.stones[0];
        const x = pad + sc * cell;
        const y = pad + sr * cell;
        const isAtari = g.libertyCount === 1;

        if (isAtari) {
          for (const [ar, ac] of g.stones) {
            ctx.strokeStyle = `rgba(220, 45, 40, ${pulse})`;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(pad + ac * cell, pad + ar * cell, cell * 0.46, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (const [lr, lc] of g.liberties) {
            ctx.fillStyle = `rgba(220, 45, 40, ${pulse})`;
            ctx.beginPath();
            ctx.arc(pad + lc * cell, pad + lr * cell, cell * 0.14, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        const badgeR = Math.max(6.5, cell * (n >= 19 ? 0.2 : 0.17));
        const bx = x + cell * 0.24;
        const by = y - cell * 0.24;
        ctx.fillStyle = isAtari ? '#d93025' : g.color === BLACK ? '#3b82f6' : '#0f766e';
        ctx.beginPath();
        ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.max(10, Math.floor(badgeR * 1.15))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(g.libertyCount), bx, by + 0.5);
      }
    }

    // 8. 错步反击红光圈
    if (wrongPulsePoint) {
      const wx = pad + wrongPulsePoint.c * cell;
      const wy = pad + wrongPulsePoint.r * cell;
      ctx.strokeStyle = '#ff2e2e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(wx, wy, cell * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 8.5 键盘/遥控器呼吸光标 & 大棋盘二次确认框
    if (keyboardActive && cursorPos && !levelLocked && !battleOver) {
      const cx = pad + cursorPos.c * cell;
      const cy = pad + cursorPos.r * cell;
      const pulse = 0.65 + 0.35 * Math.sin(now * 0.01);
      ctx.strokeStyle = `rgba(245, 158, 11, ${pulse})`;
      ctx.lineWidth = 3;
      const s = cell * 0.44;
      ctx.strokeRect(cx - s, cy - s, s * 2, s * 2);
    }

    if (pendingConfirm && !levelLocked && !battleOver) {
      const px = pad + pendingConfirm.c * cell;
      const py = pad + pendingConfirm.r * cell;
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(px, py, cell * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(22, 163, 74, 0.25)';
      ctx.fill();
    }

    // 9. 提子粒子更新 & 吃子飘字更新
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 0.7;
      ft.life -= 0.018;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = '#fde047';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 10. 礼花粒子更新
    if (confettis.length > 0) {
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      for (let i = confettis.length - 1; i >= 0; i--) {
        const c = confettis[i];
        c.x += c.vx;
        c.y += c.vy;
        c.rot += c.vrot;
        if (c.y > confettiCanvas.height + 20) {
          confettis.splice(i, 1);
          continue;
        }
        confettiCtx.save();
        confettiCtx.translate(c.x, c.y);
        confettiCtx.rotate(c.rot);
        confettiCtx.fillStyle = c.color;
        confettiCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        confettiCtx.restore();
      }
      if (confettis.length === 0) {
        confettiCanvas.classList.add('hidden');
      }
    }

    requestAnimationFrame(draw);
  }

  function drawStone(x, y, r, color) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 1.5;
    ctx.shadowOffsetY = 2.5;

    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    if (color === BLACK) {
      grad.addColorStop(0, '#5a5a5a');
      grad.addColorStop(0.4, '#222222');
      grad.addColorStop(1, '#090909');
    } else {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.7, '#f2efe9');
      grad.addColorStop(1, '#c8c2b8');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==================== 事件绑定 ====================

  canvas.addEventListener('mousemove', (e) => {
    hoverPos = screenToGrid(e.clientX, e.clientY);
  });

  canvas.addEventListener('mouseleave', () => {
    hoverPos = null;
  });

  canvas.addEventListener('click', (e) => {
    const pos = screenToGrid(e.clientX, e.clientY);
    if (pos) handleBoardClick(pos.r, pos.c);
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchMode(btn.dataset.mode);
      savePrefs();
    });
  });

  muteBtn.addEventListener('click', () => {
    const next = !Audio.isMuted();
    Audio.setMuted(next);
    muteBtn.textContent = next ? '🔇' : '🔊';
    savePrefs();
  });

  toggleVoice.addEventListener('change', () => {
    Audio.setVoiceEnabled(toggleVoice.checked);
    savePrefs();
  });

  toggleBgm?.addEventListener('change', () => {
    Audio.setBgmEnabled(toggleBgm.checked);
    savePrefs();
  });

  [toggleLiberties, toggleTerritory, toggleMoves, toggleConfirm].forEach((el) => {
    el?.addEventListener('change', savePrefs);
  });

  // 首次用户交互时唤醒古风背景音乐
  function wakeBgmOnce() {
    if (toggleBgm && toggleBgm.checked && !Audio.isMuted()) {
      Audio.startBgm();
    }
    window.removeEventListener('pointerdown', wakeBgmOnce);
    window.removeEventListener('keydown', wakeBgmOnce);
  }
  window.addEventListener('pointerdown', wakeBgmOnce, { once: true });
  window.addEventListener('keydown', wakeBgmOnce, { once: true });

  btnRules.addEventListener('click', () => rulesModal.classList.remove('hidden'));
  closeRules.addEventListener('click', () => rulesModal.classList.add('hidden'));
  btnStartFromRules.addEventListener('click', () => {
    rulesModal.classList.add('hidden');
    switchMode('campaign');
  });

  function openSettings() {
    settingsModal?.classList.remove('hidden');
  }
  function hideSettings() {
    settingsModal?.classList.add('hidden');
  }
  function openStatsModal() {
    const total = battleStats.wins + battleStats.losses;
    const rate = total > 0 ? Math.round((battleStats.wins / total) * 100) : 0;
    const circ = 263.89;
    if (statsRingFg) statsRingFg.style.strokeDashoffset = String(circ * (1 - rate / 100));
    if (statsWinrateEl) statsWinrateEl.textContent = `${rate}%`;
    if (statsTotalEl) statsTotalEl.textContent = String(total);
    if (statsWlEl) statsWlEl.textContent = `${battleStats.wins} / ${battleStats.losses}`;
    if (statsCapturesEl) statsCapturesEl.textContent = String(battleStats.totalCaptures);
    if (statsProgressEl) statsProgressEl.textContent = `${solvedLevels.size}/${LEVELS.length} · ${proSolved.size}/${getAllProPuzzles().length}`;

    if (statsBreakdownEl) {
      statsBreakdownEl.innerHTML = [5, 9, 13, 19]
        .map((sz) => {
          const s = battleStats.bySize[sz] || { w: 0, l: 0 };
          return `<div class="bd-row"><span>${sz}×${sz} 实战</span><strong>${s.w} 胜 ${s.l} 负</strong></div>`;
        })
        .join('');
    }
    statsModal?.classList.remove('hidden');
  }

  btnStats?.addEventListener('click', openStatsModal);
  closeStats?.addEventListener('click', () => statsModal?.classList.add('hidden'));
  btnCloseStats?.addEventListener('click', () => statsModal?.classList.add('hidden'));
  themeBtn?.addEventListener('click', () => {
    darkTheme = !darkTheme;
    applyTheme();
    saveProgress();
  });

  btnSettings?.addEventListener('click', openSettings);
  btnOpenSettingsInline?.addEventListener('click', openSettings);
  closeSettings?.addEventListener('click', hideSettings);
  btnSaveSettings?.addEventListener('click', hideSettings);
  btnCloseCongrats.addEventListener('click', () => congratsModal.classList.add('hidden'));

  btnRetry.addEventListener('click', () => loadLevel(currentLevelIdx));

  btnHint.addEventListener('click', () => {
    if (levelLocked) return;
    const step = LEVELS[currentLevelIdx].steps[levelStepIdx];
    if (step && step.expect.length > 0) {
      const [r, c] = step.expect[0];
      hintPoint = { r, c };
      showFeedback(feedbackBoxEl, 'info', '已在棋盘上用绿色光圈标出推荐落子点！');
    }
  });

  btnNext.addEventListener('click', () => {
    if (currentLevelIdx < LEVELS.length - 1) {
      loadLevel(currentLevelIdx + 1);
      savePrefs();
    }
  });

  btnCoachSuggest.addEventListener('click', () => {
    if (battleOver) return;
    if (battleOpponent === 'ai' && battleTurn !== playerColor) return;
    const sug = getCoachSuggestion(board, battleTurn);
    if (sug) {
      hintPoint = { r: sug.r, c: sug.c };
      const msg = `小老师建议：${sug.reason}（已用绿色光圈标出）`;
      setCoachMessage('great', msg);
      Audio.speak(sug.reason);
    } else {
      setCoachMessage('normal', '棋盘快下满啦，可以点击“停一手”结算胜负！');
    }
  });

  oppBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      battleOpponent = btn.dataset.opp;
      oppBtns.forEach((b) => b.classList.toggle('active', b.dataset.opp === battleOpponent));
      aiLevelSwitch.classList.toggle('hidden', battleOpponent !== 'ai');
      colorSwitch?.classList.toggle('hidden', battleOpponent !== 'ai');
      savePrefs();
      if (mode !== 'campaign' && mode !== 'pro') startBattle(board.size);
    });
  });

  colBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      playerColor = Number(btn.dataset.col) || BLACK;
      colBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.col) === playerColor));
      savePrefs();
      if (mode !== 'campaign' && mode !== 'pro') startBattle(board.size);
    });
  });

  aiLvBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetLv = btn.dataset.lv;
      if (targetLv === 'katago') {
        try {
          const resp = await fetch(`${katagoEndpoint}/health`);
          const data = await resp.json();
          if (!data.ready) {
            showFeedback(
              battleFeedbackEl,
              'info',
              'KataGo 服务已连接，但本机尚未安装 katago 或模型。请在终端运行：brew install katago 并放置模型到 ~/katago/model.bin.gz（当前继续使用本地高手 AI）。'
            );
            return;
          }
        } catch (_) {
          showFeedback(
            battleFeedbackEl,
            'info',
            '未检测到本地 KataGo 桥接服务（127.0.0.1:8899）。请先运行 python3 katago_server.py 启动服务后再切换。'
          );
          return;
        }
      }
      aiDifficulty = targetLv;
      aiLvBtns.forEach((b) => b.classList.toggle('active', b.dataset.lv === aiDifficulty));
      savePrefs();
      startBattle(board.size);
    });
  });

  btnTestKatago?.addEventListener('click', async () => {
    katagoEndpoint = normalizeKatagoUrl(katagoUrlInput?.value);
    if (katagoUrlInput) katagoUrlInput.value = katagoEndpoint;
    saveProgress();
    if (katagoStatusText) {
      katagoStatusText.textContent = '正在测试连接…';
      katagoStatusText.style.color = 'var(--ink-muted)';
    }
    try {
      const resp = await fetch(`${katagoEndpoint}/health`);
      const data = await resp.json();
      if (katagoStatusText) {
        if (data.ready) {
          katagoStatusText.textContent = '✅ 已成功连接 KataGo 引擎（可用）';
          katagoStatusText.style.color = 'var(--ok)';
        } else {
          katagoStatusText.textContent = '⚠️ 服务已连上，但本机缺少 katago 或模型';
          katagoStatusText.style.color = '#b45309';
        }
      }
    } catch (_) {
      if (katagoStatusText) {
        katagoStatusText.textContent = '❌ 无法连接，请确认电脑已启动 katago_server.py 且在同一 Wi-Fi';
        katagoStatusText.style.color = 'var(--warn)';
      }
    }
  });

  katagoUrlInput?.addEventListener('change', () => {
    katagoEndpoint = normalizeKatagoUrl(katagoUrlInput.value);
    katagoUrlInput.value = katagoEndpoint;
    saveProgress();
  });

  // 比赛模式开关
  toggleTourney?.addEventListener('change', () => {
    const isTourney = toggleTourney.checked;
    btnUndo.disabled = isTourney;
    btnCoachSuggest.disabled = isTourney;
    if (isTourney) {
      toggleLiberties.checked = false;
      toggleTerritory.checked = false;
      tourneyPeriods = 3;
      startTourneyClock();
      showFeedback(battleFeedbackEl, 'info', '⏱️ 比赛模式已开启：禁用悔棋、禁用小老师与气数辅助，每手 30 秒 3 次读秒！');
    } else {
      stopAllTimers();
      tourneyClockEl.classList.add('hidden');
      hideFeedback(battleFeedbackEl);
    }
  });

  // 冲段题库分类筛选与按钮
  proFiltersEl?.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => filterProPuzzles(btn.dataset.cat));
  });
  btnProRetry?.addEventListener('click', () => {
    if (proList.length > 0) loadProPuzzle(proIdx);
  });
  btnProNext?.addEventListener('click', () => {
    if (proIdx < proList.length - 1) loadProPuzzle(proIdx + 1);
  });

  // 导入本地 SGF 题库文件
  inputSgfFile?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    let added = 0;
    for (const f of files) {
      try {
        const text = await f.text();
        const parsed = parseSGF(text);
        if (parsed && parsed.root && parsed.root.children && parsed.root.children.length > 0) {
          const title = f.name.replace(/\.sgf$/i, '');
          customProPuzzles.push({
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            category: '死活计算',
            rank: '导入题',
            title,
            goal: parsed.root.props.C ? parsed.root.props.C[0] : `导入题目：${title}（请找出正解）`,
            sgf: text,
          });
          added++;
        }
      } catch (_) {}
    }
    if (added > 0) {
      saveProgress();
      filterProPuzzles('all');
      loadProPuzzle(proList.length - 1);
      showFeedback(proFeedbackEl, 'success', `成功导入 ${added} 道 SGF 题目！`);
    } else {
      showFeedback(proFeedbackEl, 'error', '未能识别有效的 SGF 分支棋谱，请检查文件格式。');
    }
    e.target.value = '';
  });

  // 终局 AI 复盘诊断（优先调用 KataGo，未就绪时用本地教练引擎）
  btnAiReview?.addEventListener('click', async () => {
    if (!battleOver) return;
    const nextColor = board.moveHistory.length % 2 === 0 ? BLACK : WHITE;
    let rec = null;
    let source = '本地教练';
    try {
      const resp = await fetch(`${katagoEndpoint}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          size: board.size,
          color: nextColor,
          moves: board.moveHistory.map((m) => ({ r: m.r, c: m.c, color: m.color })),
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.best_move) {
          rec = { r: data.best_move[0], c: data.best_move[1] };
          source = `KataGo (${data.best_gtp})`;
        }
      }
    } catch (_) {}

    if (!rec) {
      rec = getCoachSuggestion(board, nextColor);
    }
    if (rec) {
      hintPoint = { r: rec.r, c: rec.c };
      const letters = 'ABCDEFGHJKLMNOPQRST';
      const coord = `${letters[rec.c]}${board.size - rec.r}`;
      showFeedback(battleFeedbackEl, 'info', `📊 ${source} 诊断：第 ${replayIndex} 手后最佳选点在 ${coord}（已用绿色光圈标出）。`);
    }
  });

  btnUndo.addEventListener('click', () => {
    if (battleOver || battleSnapshots.length === 0) return;
    if (battleOpponent === 'ai' && battleTurn !== playerColor) return;
    board = battleSnapshots.pop();
    if (battleOpponent === 'local') {
      battleTurn = battleTurn === BLACK ? WHITE : BLACK;
      turnBanner.textContent = battleTurn === BLACK ? '轮到黑棋落子' : '轮到白棋落子';
    }
    hintPoint = null;
    updateBattleStats();
    hideFeedback(battleFeedbackEl);
    setCoachMessage('normal', '已经帮你退回上一步啦，再仔细想想怎么走吧！');
  });

  btnPass.addEventListener('click', () => {
    if (battleOver) return;
    if (battleOpponent === 'ai' && battleTurn !== playerColor) return;
    board.pass();
    consecutivePasses++;
    const who = battleTurn === BLACK ? '黑棋' : '白棋';
    showFeedback(battleFeedbackEl, 'info', `${who}选择了“停一手”（Pass）。`);
    if (consecutivePasses >= 2) {
      settle9x9Battle();
      return;
    }
    if (battleOpponent === 'local') {
      battleTurn = battleTurn === BLACK ? WHITE : BLACK;
      turnBanner.textContent = battleTurn === BLACK ? '轮到黑棋落子' : '轮到白棋落子';
      return;
    }
    triggerAIMove(sessionToken);
  });

  btnRestartBattle.addEventListener('click', () => {
    const sz = mode === 'capture5' ? 5 : mode === 'battle9' ? 9 : mode === 'battle13' ? 13 : 19;
    startBattle(sz);
  });

  // 让子设置
  hcpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      handicapCount = Number(btn.dataset.hcp) || 0;
      hcpBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.hcp) === handicapCount));
      savePrefs();
      startBattle(board.size);
    });
  });

  // 皮肤切换
  skinBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.skin;
      const sk = SKINS[key];
      if (!sk) return;
      if (playerXp < sk.unlockXp) {
        Audio.playError();
        const msg = `「${sk.name}」需要达到 ${sk.unlockXp} XP 才能解锁哦（你当前 ${playerXp} XP），继续闯关或下棋吧！`;
        Audio.speak(msg);
        if (mode === 'campaign') showFeedback(feedbackBoxEl, 'info', msg);
        else showFeedback(battleFeedbackEl, 'info', msg);
        return;
      }
      currentSkin = key;
      renderSkinButtons();
      savePrefs();
    });
  });

  // 终局复盘回放
  function applyReplayStep(targetIdx) {
    if (!initialBattleBoard || !battleOver) return;
    replayIndex = Math.max(0, Math.min(fullBattleMoves.length, targetIdx));
    const b = initialBattleBoard.clone();
    for (let i = 0; i < replayIndex; i++) {
      const m = fullBattleMoves[i];
      b.playMove(m.r, m.c, m.color);
    }
    board = b;
    replayLabelEl.textContent = `复盘：第 ${replayIndex} / ${fullBattleMoves.length} 手`;
  }

  btnRepStart?.addEventListener('click', () => applyReplayStep(0));
  btnRepPrev?.addEventListener('click', () => applyReplayStep(replayIndex - 1));
  btnRepNext?.addEventListener('click', () => applyReplayStep(replayIndex + 1));
  btnRepEnd?.addEventListener('click', () => applyReplayStep(fullBattleMoves.length));

  // 键盘与电视遥控器方向键 + 数字键 1~9 九宫格瞬移 + Enter 落子
  window.addEventListener('keydown', (e) => {
    if (
      !rulesModal.classList.contains('hidden') ||
      !congratsModal.classList.contains('hidden') ||
      (settingsModal && !settingsModal.classList.contains('hidden')) ||
      (statsModal && !statsModal.classList.contains('hidden'))
    ) {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
        rulesModal.classList.add('hidden');
        congratsModal.classList.add('hidden');
        settingsModal?.classList.add('hidden');
        statsModal?.classList.add('hidden');
      }
      return;
    }

    const n = board.size;
    if (!cursorPos) cursorPos = { r: Math.floor(n / 2), c: Math.floor(n / 2) };

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      keyboardActive = true;
      cursorPos.r = Math.max(0, cursorPos.r - 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      keyboardActive = true;
      cursorPos.r = Math.min(n - 1, cursorPos.r + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      keyboardActive = true;
      cursorPos.c = Math.max(0, cursorPos.c - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      keyboardActive = true;
      cursorPos.c = Math.min(n - 1, cursorPos.c + 1);
    } else if (/^[1-9]$/.test(e.key)) {
      // 数字键 1~9 对应九宫格瞬移（1左上，5天元，9右下）
      keyboardActive = true;
      const num = Number(e.key) - 1;
      const zoneR = Math.floor(num / 3); // 0, 1, 2
      const zoneC = num % 3;             // 0, 1, 2
      const anchors = n <= 5 ? [1, 2, 3] : n <= 9 ? [2, 4, 6] : [Math.floor(n * 0.25), Math.floor(n / 2), Math.floor(n * 0.75)];
      cursorPos = { r: anchors[zoneR], c: anchors[zoneC] };
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (keyboardActive) {
        e.preventDefault();
        handleBoardClick(cursorPos.r, cursorPos.c, true);
      }
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // 启动
  applyTheme();
  renderRankUI();
  resizeCanvas();
  restorePrefsAndResume();
  requestAnimationFrame(draw);
})();
