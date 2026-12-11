/**
 * 围棋核心规则引擎与新手教学 AI
 * 支持 5x5 / 7x7 / 9x9 棋盘，包含气数计算、提子、打劫、禁着点与领地估算
 */
(function (global) {
  const EMPTY = 0;
  const BLACK = 1;
  const WHITE = 2;

  function opponent(color) {
    return color === BLACK ? WHITE : BLACK;
  }

  class GoBoard {
    constructor(size = 9) {
      this.size = size;
      this.grid = Array.from({ length: size }, () => Array(size).fill(EMPTY));
      this.koPoint = null; // { r, c } 上一手形成的劫争禁着点
      this.captures = { [BLACK]: 0, [WHITE]: 0 };
      this.lastMove = null; // { r, c, color }
      this.moveHistory = [];
      this.historyHashes = new Set([this.getBoardHash()]);
    }

    getBoardHash() {
      return this.grid.map((row) => row.join('')).join('');
    }

    pass() {
      this.koPoint = null;
      this.lastMove = null;
    }

    clone() {
      const b = new GoBoard(this.size);
      b.grid = this.grid.map((row) => row.slice());
      b.koPoint = this.koPoint ? { ...this.koPoint } : null;
      b.captures = { ...this.captures };
      b.lastMove = this.lastMove ? { ...this.lastMove } : null;
      b.moveHistory = this.moveHistory.slice();
      b.historyHashes = new Set(this.historyHashes);
      return b;
    }

    inBounds(r, c) {
      return r >= 0 && r < this.size && c >= 0 && c < this.size;
    }

    neighbors(r, c) {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      const res = [];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (this.inBounds(nr, nc)) res.push([nr, nc]);
      }
      return res;
    }

    /**
     * 获取指定位置所在连通块的所有棋子坐标与气坐标集合
     */
    getGroup(r, c) {
      const color = this.grid[r][c];
      if (color === EMPTY) return null;

      const visited = new Set();
      const stones = [];
      const liberties = new Set();
      const stack = [[r, c]];
      visited.add(`${r},${c}`);

      while (stack.length > 0) {
        const [cr, cc] = stack.pop();
        stones.push([cr, cc]);
        for (const [nr, nc] of this.neighbors(cr, cc)) {
          const val = this.grid[nr][nc];
          const key = `${nr},${nc}`;
          if (val === EMPTY) {
            liberties.add(key);
          } else if (val === color && !visited.has(key)) {
            visited.add(key);
            stack.push([nr, nc]);
          }
        }
      }

      return {
        color,
        stones,
        liberties: Array.from(liberties).map((k) => k.split(',').map(Number)),
        libertyCount: liberties.size,
      };
    }

    /**
     * 获取当前棋盘上所有连通块（用于渲染气数与预警）
     */
    getAllGroups() {
      const seen = new Set();
      const groups = [];
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          const key = `${r},${c}`;
          if (this.grid[r][c] !== EMPTY && !seen.has(key)) {
            const g = this.getGroup(r, c);
            for (const [sr, sc] of g.stones) {
              seen.add(`${sr},${sc}`);
            }
            groups.push(g);
          }
        }
      }
      return groups;
    }

    /**
     * 检查落子是否合法，并返回模拟结果（不修改当前棋盘）
     */
    checkMove(r, c, color) {
      if (!this.inBounds(r, c)) {
        return { legal: false, reason: '超出棋盘范围' };
      }
      if (this.grid[r][c] !== EMPTY) {
        return { legal: false, reason: '此处已有棋子' };
      }
      if (this.koPoint && this.koPoint.r === r && this.koPoint.c === c) {
        return { legal: false, reason: '打劫禁着点，需先寻劫' };
      }

      // 模拟落子
      const sim = this.clone();
      sim.grid[r][c] = color;
      const opp = opponent(color);
      const capturedStones = [];

      // 检查相邻对方棋块是否没气
      for (const [nr, nc] of sim.neighbors(r, c)) {
        if (sim.grid[nr][nc] === opp) {
          const g = sim.getGroup(nr, nc);
          if (g && g.libertyCount === 0) {
            for (const [sr, sc] of g.stones) {
              sim.grid[sr][sc] = EMPTY;
              capturedStones.push([sr, sc]);
            }
          }
        }
      }

      // 检查己方棋块是否有气（无气且未提子则为自杀禁着点）
      const selfGroup = sim.getGroup(r, c);
      if (selfGroup.libertyCount === 0 && capturedStones.length === 0) {
        return { legal: false, reason: '禁着点：落子后己方无气' };
      }

      // 判定是否形成新劫争：只提了对方 1 颗子，且自己落下的这颗子成孤子且只有 1 口气
      let nextKo = null;
      if (
        capturedStones.length === 1 &&
        selfGroup.stones.length === 1 &&
        selfGroup.libertyCount === 1
      ) {
        nextKo = { r: capturedStones[0][0], c: capturedStones[0][1] };
      }

      // 检查全局同型再现（Superko：防止三劫循环、摇橹劫等无限重复局面）
      const nextHash = sim.getBoardHash();
      if (this.historyHashes.has(nextHash)) {
        return { legal: false, reason: '禁着点：全局同型再现（禁止循环重复）' };
      }

      return {
        legal: true,
        captured: capturedStones,
        nextKo,
        selfLiberties: selfGroup.libertyCount,
      };
    }

    /**
     * 实际执行落子
     */
    playMove(r, c, color) {
      const check = this.checkMove(r, c, color);
      if (!check.legal) return check;

      this.grid[r][c] = color;
      for (const [cr, cc] of check.captured) {
        this.grid[cr][cc] = EMPTY;
      }
      this.captures[color] += check.captured.length;
      this.koPoint = check.nextKo;
      this.lastMove = { r, c, color };
      this.moveHistory.push({ r, c, color, captured: check.captured });
      this.historyHashes.add(this.getBoardHash());

      return {
        legal: true,
        captured: check.captured,
        selfLiberties: check.selfLiberties,
      };
    }

    /**
     * 估算当前双方势力范围与领地（Flood-Fill 严格围空 + 未封闭区域势力波）
     */
    estimateTerritory() {
      const n = this.size;
      const influence = Array.from({ length: n }, () => Array(n).fill(0));
      const map = Array.from({ length: n }, () => Array(n).fill(0)); // >0 黑势力, <0 白势力

      // 1. 先计算棋子辐射影响力（用于未封闭公共区域）
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const v = this.grid[r][c];
          if (v === EMPTY) continue;
          const sign = v === BLACK ? 1 : -1;
          const g = this.getGroup(r, c);
          const weight = g && g.libertyCount === 1 ? 0.35 : 1.0;

          for (let rr = 0; rr < n; rr++) {
            for (let cc = 0; cc < n; cc++) {
              const dist = Math.abs(rr - r) + Math.abs(cc - c);
              if (dist <= 3) {
                influence[rr][cc] += sign * weight * Math.pow(0.55, dist);
              }
            }
          }
        }
      }

      // 2. Flood-Fill 扫描连通空地，判定是否被单方完全围住（解决大空漏算）
      const visited = Array.from({ length: n }, () => Array(n).fill(false));
      let blackScore = 0;
      let whiteScore = 0;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (this.grid[r][c] === BLACK) {
            blackScore += 1;
            map[r][c] = 1;
          } else if (this.grid[r][c] === WHITE) {
            whiteScore += 1;
            map[r][c] = -1;
          } else if (!visited[r][c]) {
            const region = [];
            const stack = [[r, c]];
            visited[r][c] = true;
            let touchBlack = false;
            let touchWhite = false;

            while (stack.length > 0) {
              const [cr, cc] = stack.pop();
              region.push([cr, cc]);
              for (const [nr, nc] of this.neighbors(cr, cc)) {
                const nv = this.grid[nr][nc];
                if (nv === BLACK) touchBlack = true;
                else if (nv === WHITE) touchWhite = true;
                else if (!visited[nr][nc]) {
                  visited[nr][nc] = true;
                  stack.push([nr, nc]);
                }
              }
            }

            if (touchBlack && !touchWhite) {
              // 纯黑空（即使很大也 100% 计入）
              blackScore += region.length;
              for (const [rr, cc] of region) map[rr][cc] = 1;
            } else if (touchWhite && !touchBlack) {
              // 纯白空
              whiteScore += region.length;
              for (const [rr, cc] of region) map[rr][cc] = -1;
            } else {
              // 公共未封闭区域，按势力波估算
              for (const [rr, cc] of region) {
                const inf = influence[rr][cc];
                map[rr][cc] = inf;
                if (inf > 0.35) blackScore += 1;
                else if (inf < -0.35) whiteScore += 1;
              }
            }
          }
        }
      }

      return { map, blackScore, whiteScore };
    }
  }

  /**
   * 评估单步落子的启发式分数（供不同难度 AI 与 MCTS 先验复用）
   */
  function scoreCandidateMove(board, r, c, aiColor, jitter = 1.5) {
    const res = board.checkMove(r, c, aiColor);
    if (!res.legal) return null;

    const n = board.size;
    const opp = opponent(aiColor);
    let score = Math.random() * jitter;

    // 1. 提子最高优先级
    if (res.captured.length > 0) {
      score += 65 + res.captured.length * 28;
    }

    // 2. 落子后自己只有 1 口气（送吃），大幅扣分（除非提了子）
    if (res.selfLiberties === 1 && res.captured.length === 0) {
      score -= 48;
    }

    // 3. 拯救己方叫吃棋块 + 连接两块己方棋子
    let friendGroups = 0;
    const seenGroups = new Set();
    for (const [nr, nc] of board.neighbors(r, c)) {
      if (board.grid[nr][nc] === aiColor) {
        const g = board.getGroup(nr, nc);
        if (g) {
          const gk = `${g.stones[0][0]},${g.stones[0][1]}`;
          if (!seenGroups.has(gk)) {
            seenGroups.add(gk);
            friendGroups++;
          }
          if (g.libertyCount === 1 && res.selfLiberties >= 2) {
            score += 48 + g.stones.length * 12;
          }
        }
      }
    }
    if (friendGroups >= 2) score += 14; // 连接两块棋

    // 4. 叫吃对方 + 切断对方
    const sim = board.clone();
    sim.playMove(r, c, aiColor);
    let oppGroups = 0;
    const seenOpp = new Set();
    for (const [nr, nc] of sim.neighbors(r, c)) {
      if (sim.grid[nr][nc] === opp) {
        const g = sim.getGroup(nr, nc);
        if (g) {
          const gk = `${g.stones[0][0]},${g.stones[0][1]}`;
          if (!seenOpp.has(gk)) {
            seenOpp.add(gk);
            oppGroups++;
          }
          if (g.libertyCount === 1) {
            score += 24 + g.stones.length * 8;
          }
        }
      }
    }
    if (oppGroups >= 2) score += 12; // 切断对方两块棋

    // 5. 避免填自己的真眼
    const neighs = board.neighbors(r, c);
    if (neighs.every(([nr, nc]) => board.grid[nr][nc] === aiColor)) {
      score -= 55;
    }

    // 6. 位置价值：9路以上偏好三线/四线占角与边线，5路偏好中心
    const edgeDist = Math.min(r, c, n - 1 - r, n - 1 - c);
    if (n >= 9) {
      if (edgeDist === 2 || edgeDist === 3) score += 9;
      else if (edgeDist === 1) score += 2;
      else if (edgeDist === 0) score -= 7;
    } else {
      if (edgeDist >= 1) score += 6;
    }

    // 7. 接触战加分
    let adjFriend = 0;
    let adjOpp = 0;
    for (const [nr, nc] of neighs) {
      if (board.grid[nr][nc] === aiColor) adjFriend++;
      if (board.grid[nr][nc] === opp) adjOpp++;
    }
    score += adjFriend * 4 + adjOpp * 5;

    return { r, c, score, sim };
  }

  function getSortedCandidates(board, color, jitter = 1.5) {
    const n = board.size;
    const list = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const item = scoreCandidateMove(board, r, c, color, jitter);
        if (item) list.push(item);
      }
    }
    list.sort((a, b) => b.score - a.score);
    return list;
  }

  /**
   * 入门 AI（1 步启发式）
   */
  function pickAIMove(board, aiColor = WHITE) {
    const candidates = getSortedCandidates(board, aiColor, 2.0);
    if (candidates.length === 0 || candidates[0].score < -25) return null;
    const topK = candidates.slice(0, Math.min(2, candidates.length));
    if (topK.length > 1 && topK[0].score - topK[1].score < 4) {
      return topK[Math.floor(Math.random() * topK.length)];
    }
    return topK[0];
  }

  /**
   * 进阶 AI（2-ply 战术预判：看自己这步之后，对手最强反击会造成多大损失）
   */
  function pickMediumAIMove(board, aiColor = WHITE) {
    const opp = opponent(aiColor);
    const candidates = getSortedCandidates(board, aiColor, 0.8).slice(0, 12);
    if (candidates.length === 0 || candidates[0].score < -25) return null;

    let best = null;
    for (const cand of candidates) {
      let netScore = cand.score;
      // 模拟对手最强反击（对手提子或叫吃）
      const oppCands = getSortedCandidates(cand.sim, opp, 0.2);
      if (oppCands.length > 0) {
        const oppBest = oppCands[0];
        // 对手如果能提子或严重反击，扣掉部分收益
        netScore -= Math.max(0, oppBest.score - 15) * 0.55;
      }
      if (!best || netScore > best.score) {
        best = { r: cand.r, c: cand.c, score: netScore };
      }
    }
    return best;
  }

  /**
   * 高手 AI（MCTS 蒙特卡洛树搜索 + Heavy Playout，纯前端 400ms 预算）
   */
  function pickHardAIMove(board, aiColor = WHITE, budgetMs = 420) {
    const opp = opponent(aiColor);
    const n = board.size;
    const rootCands = getSortedCandidates(board, aiColor, 0.5)
      .filter((c) => c.score > -28)
      .slice(0, n >= 13 ? 12 : 15);

    if (rootCands.length === 0) return null;
    if (rootCands.length === 1) return rootCands[0];

    // 如果有明显的绝杀提子（>= 3子），直接下
    if (rootCands[0].score >= 140) return rootCands[0];

    const nodes = rootCands.map((c) => ({
      r: c.r,
      c: c.c,
      simBoard: c.sim,
      prior: c.score,
      visits: 0,
      wins: 0,
    }));

    const startTime = Date.now();
    const playoutDepth = n === 5 ? 16 : n === 9 ? 22 : 14;
    let totalVisits = 0;

    // 快速模拟单步（优先吃子/逃气/不填眼）
    function fastPlayoutMove(simB, color) {
      const empties = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (simB.grid[r][c] === EMPTY) empties.push([r, c]);
        }
      }
      if (empties.length === 0) return null;

      // 随机抽样最多 18 个空位做快速筛选，保证极高模拟吞吐量
      const sampleCount = Math.min(empties.length, n >= 13 ? 16 : 24);
      let bestMove = null;
      let bestVal = -999;

      for (let i = 0; i < sampleCount; i++) {
        const idx = i + Math.floor(Math.random() * (empties.length - i));
        const [r, c] = empties[idx];
        empties[idx] = empties[i];

        const chk = simB.checkMove(r, c, color);
        if (!chk.legal) continue;

        let val = Math.random() * 3;
        if (chk.captured.length > 0) val += 50 + chk.captured.length * 15;
        if (chk.selfLiberties === 1 && chk.captured.length === 0) val -= 35;
        const neighs = simB.neighbors(r, c);
        if (neighs.every(([nr, nc]) => simB.grid[nr][nc] === color)) val -= 45;

        if (val > bestVal) {
          bestVal = val;
          bestMove = [r, c];
        }
      }
      return bestMove && bestVal > -20 ? bestMove : null;
    }

    while (Date.now() - startTime < budgetMs) {
      // UCB1 选择根节点子节点（结合先验分）
      let selected = nodes[0];
      let bestUcb = -Infinity;
      for (const node of nodes) {
        if (node.visits === 0) {
          selected = node;
          break;
        }
        const winRate = node.wins / node.visits;
        const explore = 0.9 * Math.sqrt(Math.log(totalVisits + 1) / node.visits);
        const priorBias = Math.max(-0.15, Math.min(0.25, node.prior / 350));
        const ucb = winRate + explore + priorBias / (1 + node.visits * 0.25);
        if (ucb > bestUcb) {
          bestUcb = ucb;
          selected = node;
        }
      }

      // 执行一次 Playout
      const sim = selected.simBoard.clone();
      let turn = opp;
      let passes = 0;
      for (let step = 0; step < playoutDepth; step++) {
        const mv = fastPlayoutMove(sim, turn);
        if (!mv) {
          passes++;
          if (passes >= 2) break;
        } else {
          passes = 0;
          sim.playMove(mv[0], mv[1], turn);
        }
        turn = opponent(turn);
      }

      // 评估最终局面（领地 + 提子）
      const est = sim.estimateTerritory();
      const myTerr = aiColor === BLACK ? est.blackScore : est.whiteScore;
      const oppTerr = aiColor === BLACK ? est.whiteScore : est.blackScore;
      const capDiff = (sim.captures[aiColor] - sim.captures[opp]) * 2.2;
      const diff = myTerr - oppTerr + capDiff;
      const reward = 1 / (1 + Math.exp(-diff * 0.25)); // Sigmoid 映射到 (0, 1)

      selected.visits++;
      selected.wins += reward;
      totalVisits++;
    }

    // 选择访问次数最多且胜率稳健的着点
    nodes.sort((a, b) => b.visits - a.visits || b.wins / b.visits - a.wins / a.visits);
    return { r: nodes[0].r, c: nodes[0].c, visits: nodes[0].visits, winRate: nodes[0].wins / nodes[0].visits };
  }

  function pickSmartAIMove(board, aiColor = WHITE, level = 'medium') {
    if (level === 'easy') return pickAIMove(board, aiColor);
    if (level === 'hard') return pickHardAIMove(board, aiColor, 420);
    return pickMediumAIMove(board, aiColor);
  }

  /**
   * 围棋小老师：为小学生玩家分析刚刚这一手棋的棋理，给出通俗鼓励或提醒
   */
  function analyzePlayerMove(boardBefore, boardAfter, r, c, color = BLACK) {
    const opp = opponent(color);
    const move = boardAfter.lastMove;
    const capturedCount = boardAfter.captures[color] - boardBefore.captures[color];

    if (capturedCount > 0) {
      return {
        mood: 'great',
        text: `太棒了！你吃掉了对方 ${capturedCount} 颗棋子，真是吃子小能手！`,
      };
    }

    // 检查是否救活了原本只有 1 口气的己方棋块
    for (const [nr, nc] of boardBefore.neighbors(r, c)) {
      if (boardBefore.grid[nr][nc] === color) {
        const oldG = boardBefore.getGroup(nr, nc);
        const newG = boardAfter.getGroup(r, c);
        if (oldG && oldG.libertyCount === 1 && newG && newG.libertyCount >= 2) {
          return {
            mood: 'great',
            text: `及时救援！你把原本只剩 1 口气的小伙伴救出来啦，现在有 ${newG.libertyCount} 口气！`,
          };
        }
      }
    }

    // 检查是否叫吃了对方
    let atariTarget = 0;
    for (const [nr, nc] of boardAfter.neighbors(r, c)) {
      if (boardAfter.grid[nr][nc] === opp) {
        const g = boardAfter.getGroup(nr, nc);
        if (g && g.libertyCount === 1) {
          atariTarget = Math.max(atariTarget, g.stones.length);
        }
      }
    }
    if (atariTarget > 0) {
      return {
        mood: 'good',
        text: `好棋！这一手叫“打吃”，让白棋只剩 1 口气啦，看它怎么逃！`,
      };
    }

    // 检查自己落子后是否只剩 1 口气（送吃提醒）
    const selfG = boardAfter.getGroup(r, c);
    if (selfG && selfG.libertyCount === 1) {
      return {
        mood: 'warn',
        text: `哎呀小心！你这颗棋子落下去只有 1 口气，容易被吃掉哦，可以点“悔棋”重下！`,
      };
    }

    // 检查是否占角或星位
    const n = boardAfter.size;
    if (boardAfter.moveHistory.length <= 6) {
      const edgeDist = Math.min(r, c, n - 1 - r, n - 1 - c);
      if (n >= 9 && (edgeDist === 2 || edgeDist === 3)) {
        return {
          mood: 'good',
          text: `开局抢占“金角银边”，眼光真不错！角上最容易围地盘哦。`,
        };
      }
    }

    return {
      mood: 'normal',
      text: `稳健的一手！继续观察哪块棋需要连接或围空吧。`,
    };
  }

  /**
   * 围棋小老师：“帮我想一招”——给出推荐落子坐标与通俗理由
   */
  function getCoachSuggestion(board, color = BLACK) {
    const n = board.size;
    const opp = opponent(color);
    let best = null;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const check = board.checkMove(r, c, color);
        if (!check.legal) continue;

        let score = 0;
        let reason = '这一手可以稳步扩大你的地盘，连接周围的棋子！';

        if (check.captured.length > 0) {
          score = 100 + check.captured.length * 20;
          reason = `快点这里！可以一口气提掉对方 ${check.captured.length} 颗棋子！`;
        } else {
          // 救己方 1 口气棋块
          let saved = 0;
          for (const [nr, nc] of board.neighbors(r, c)) {
            if (board.grid[nr][nc] === color) {
              const g = board.getGroup(nr, nc);
              if (g && g.libertyCount === 1 && check.selfLiberties >= 2) {
                saved = Math.max(saved, g.stones.length);
              }
            }
          }
          if (saved > 0) {
            score = 85 + saved * 10;
            reason = `快救救这里！你的 ${saved} 颗黑棋只剩 1 口气了，走这里可以长气逃生！`;
          } else {
            // 叫吃对方
            const sim = board.clone();
            sim.playMove(r, c, color);
            let atari = 0;
            for (const [nr, nc] of sim.neighbors(r, c)) {
              if (sim.grid[nr][nc] === opp) {
                const g = sim.getGroup(nr, nc);
                if (g && g.libertyCount === 1) atari = Math.max(atari, g.stones.length);
              }
            }
            if (atari > 0 && check.selfLiberties >= 2) {
              score = 65 + atari * 5;
              reason = `好机会！走这里可以“打吃”白棋，让它只剩 1 口气！`;
            } else {
              // 避开填自己真眼和送吃
              if (check.selfLiberties === 1) score -= 50;
              const neighs = board.neighbors(r, c);
              if (neighs.every(([nr, nc]) => board.grid[nr][nc] === color)) score -= 60;
              const edgeDist = Math.min(r, c, n - 1 - r, n - 1 - c);
              if (n >= 9 && (edgeDist === 2 || edgeDist === 3)) {
                score += 12;
                reason = `去占领角落或边上的三线、四线，最容易围出大块地盘！`;
              } else if (edgeDist >= 1) {
                score += 6;
              }
            }
          }
        }

        if (!best || score > best.score) {
          best = { r, c, score, reason };
        }
      }
    }

    return best;
  }

  global.GoEngine = {
    EMPTY,
    BLACK,
    WHITE,
    opponent,
    GoBoard,
    pickAIMove,
    pickSmartAIMove,
    analyzePlayerMove,
    getCoachSuggestion,
  };
})(window);
