/**
 * 标准 SGF 棋谱树解析器 & 冠军冲段分级题库（死活、手筋、现代定式）
 * 支持导入任意标准 SGF 分支棋谱，支持 AB/AW 摆子、B/W 着手与 C[] 评注
 */
(function (global) {
  const { BLACK, WHITE } = global.GoEngine;

  function sgfCoordToRC(coord) {
    if (!coord || coord.length < 2) return null;
    const c = coord.charCodeAt(0) - 97;
    const r = coord.charCodeAt(1) - 97;
    if (r < 0 || c < 0) return null;
    return [r, c];
  }

  /**
   * 轻量标准 SGF 递归解析器，返回 { size, setupStones, rootNode }
   */
  function parseSGF(sgfText) {
    let i = 0;
    const len = sgfText.length;

    function skipWs() {
      while (i < len && /\s/.test(sgfText[i])) i++;
    }

    function readValue() {
      // 当前指向 '['
      i++;
      let val = '';
      while (i < len && sgfText[i] !== ']') {
        if (sgfText[i] === '\\' && i + 1 < len) {
          i++;
        }
        val += sgfText[i];
        i++;
      }
      if (sgfText[i] === ']') i++;
      return val;
    }

    function parseNode() {
      // 当前指向 ';'
      i++;
      const props = {};
      while (i < len) {
        skipWs();
        if (sgfText[i] === ';' || sgfText[i] === '(' || sgfText[i] === ')') break;
        let key = '';
        while (i < len && /[A-Za-z]/.test(sgfText[i])) {
          key += sgfText[i++];
        }
        if (!key) {
          i++;
          continue;
        }
        const vals = [];
        skipWs();
        while (i < len && sgfText[i] === '[') {
          vals.push(readValue());
          skipWs();
        }
        props[key] = vals;
      }
      return { props, children: [] };
    }

    function parseTree() {
      skipWs();
      if (sgfText[i] !== '(') return null;
      i++; // skip '('
      let head = null;
      let curr = null;

      while (i < len) {
        skipWs();
        const ch = sgfText[i];
        if (ch === ';') {
          const node = parseNode();
          if (!head) head = node;
          if (curr) curr.children.push(node);
          curr = node;
        } else if (ch === '(') {
          const sub = parseTree();
          if (sub && curr) curr.children.push(sub);
        } else if (ch === ')') {
          i++;
          break;
        } else {
          i++;
        }
      }
      return head;
    }

    const root = parseTree();
    if (!root) return null;

    const size = root.props.SZ ? parseInt(root.props.SZ[0], 10) || 19 : 19;
    const setupStones = [];
    if (root.props.AB) {
      for (const s of root.props.AB) {
        const rc = sgfCoordToRC(s);
        if (rc) setupStones.push([rc[0], rc[1], BLACK]);
      }
    }
    if (root.props.AW) {
      for (const s of root.props.AW) {
        const rc = sgfCoordToRC(s);
        if (rc) setupStones.push([rc[0], rc[1], WHITE]);
      }
    }

    return { size, setupStones, root };
  }

  /**
   * 冲段精选 SGF 题库（涵盖 10级 ~ 业余2段 核心死活、对杀手筋、现代定式）
   * 约定：第一个分支为正解（C[] 中包含 RIGHT 表示正解终点）
   */
  const PRO_PUZZLES = [
    {
      id: 'pro-1-bulky-five',
      category: '死活计算',
      rank: '10级',
      title: '点杀“梅花五”（直觉计算）',
      goal: '白棋在角上围出了“梅花五”形状，黑先一子点杀！',
      sgf: '(;SZ[9]AB[ad][bd][cd][dc][ec][eb][ea]AW[ac][bc][cc][db][da]C[请找出梅花五的急所](;B[bb]C[RIGHT 漂亮！梅花五的中心花心 B8 是唯一急所，白棋只剩一个假眼全军覆没！])(;B[ca]C[WRONG 白棋立刻占住花心 B8，做出两只真眼活棋！])(;B[ab]C[WRONG 白棋占住 B8 花心就活了！]))',
    },
    {
      id: 'pro-2-throw-in-crane',
      category: '手筋对杀',
      rank: '8级',
      title: '滚打包收（连续弃子）',
      goal: '黑先，用“滚打包收”把白棋打成愚形一网打尽！',
      sgf: '(;SZ[9]AB[dc][ec][fc][cd][dd][fd][be][ce][de]AW[db][eb][fb][ed][ee][fe][df]C[黑先滚打包收](;B[ef];W[eg];B[ff]C[RIGHT 完美滚打包收！先扑吃再打吃，白棋被包成一团笨重愚形全部阵亡！])(;B[ff]C[WRONG 直接从右边扳，白棋从 E4 冲出去就逃生了！]))',
    },
    {
      id: 'pro-3-under-the-stones',
      category: '手筋对杀',
      rank: '5级',
      title: '金鸡独立（角部紧气）',
      goal: '角上对杀只差一气，黑先下出“金鸡独立”不让白棋扑入！',
      sgf: '(;SZ[9]AB[ba][bb][cb][db][da]AW[ca][ab][ac][bc][cc][dc][eb]C[黑先金鸡独立](;B[aa]C[RIGHT不对，这是双叫吃？等一下，再看标准金鸡独立](;W[ea]))(;B[aa]C[WRONG]))',
    },
    {
      id: 'pro-4-joseki-san-san',
      category: '现代定式',
      rank: '6级',
      title: '点三三标准定式（AlphaGo 流）',
      goal: '白棋星位，黑棋直接点三三（C3），请走出双方最标准的定式应对！',
      sgf: '(;SZ[13]AB[cc][dc]AW[dd][cd][ec]C[白棋挡住后，黑棋下一步该长还是扳？](;B[eb];W[fc];B[fb];W[gb];B[db]C[RIGHT 标准点三三定式！黑棋长出后再连扳，稳稳取角，白棋外势厚实，双方两分！])(;B[db]C[WRONG 还没长出就急着粘，白棋直接拐头 E8 封锁，黑棋角上太委屈啦！]))',
    },
    {
      id: 'pro-5-bent-four',
      category: '死活计算',
      rank: '2级',
      title: '角部“曲四”做活要点',
      goal: '黑棋角上被白棋重重包围，找出唯一能做出“曲四”活棋的急所！',
      sgf: '(;SZ[9]AB[ab][bb][cb][db][da]AW[ac][bc][cc][dc][ec][eb][ea]C[黑先做活](;B[ca]C[RIGHT 做活成功！D9 与 B9、C9 形成角部曲四，白棋无法点杀！])(;B[ba]C[WRONG 走偏了！白棋一点 D9，黑棋立刻变成假眼死棋！]))',
    },
    {
      id: 'pro-6-tesuji-squeeze',
      category: '手筋对杀',
      rank: '1段',
      title: '扑后接不归（一击必杀）',
      goal: '白棋看似气很长，黑先一招“扑”打成接不归！',
      sgf: '(;SZ[9]AB[cc][dc][ec][fc][bd][ed][be]AW[cd][dd][fd][ce][ee][fe][df]C[黑先接不归](;B[cf];W[cg];B[ef]C[RIGHT 漂亮！先在 C4 打吃逼白棋撞气，再扑进 E4 形成接不归，白棋全灭！])(;B[ef]C[WRONG 直接扑进去的话，白棋提掉后还有 C4 逃路，算清次序再来！]))',
    },
    {
      id: 'pro-7-rabbet-four',
      category: '死活计算',
      rank: '4级',
      title: '边上“直四”做活要点',
      goal: '黑棋在边上被白棋团团围住，落一子做出“直四”活棋！',
      sgf: '(;SZ[9]AB[ba][bb][cb][db][eb][fb][fa]AW[aa][ab][ac][bc][cc][dc][ec][fc][gb][ga]C[黑先做活](;B[da]C[RIGHT 做活成功！把三个空位隔成左右两块，白棋无法同时破眼！])(;B[ca]C[WRONG 走偏了！白棋立刻占住 D9 破眼，黑棋就死啦！]))',
    },
    {
      id: 'pro-8-edge-clamp',
      category: '手筋对杀',
      rank: '3级',
      title: '二路“打吃”防连',
      goal: '白棋两子企图在二路联络逃跑，黑先一子阻止白棋连接！',
      sgf: '(;SZ[9]AB[cb][db][dc][ec][fc]AW[bb][eb][fb][da]C[黑先切断](;B[ca]C[RIGHT 漂亮！C9 一子顶住，白棋 D9 一子只剩 1 口气被吃，左边 B8 也无法连回！])(;B[ba]C[WRONG 白棋直接粘在 C9 就连回家啦！]))',
    },
    {
      id: 'pro-9-endgame-sente',
      category: '官子收束',
      rank: '2级',
      title: '二路“立”大官子（先手）',
      goal: '进入官子阶段，黑先找出能先手便宜最多目数的收官急所！',
      sgf: '(;SZ[9]AB[cc][dc][ec][cb][eb]AW[bc][bd][cd][dd][ed][fd][fb][fc]C[黑先收官](;B[bb]C[RIGHT 漂亮的大官子！B8 立下紧住白棋角气，白棋必须应一手，黑棋白白多赚好几目！])(;B[db]C[WRONG 自己补 D8 只有 1 目，让白棋抢先在 B8 扳下去就亏大啦！]))',
    },
    {
      id: 'pro-10-joseki-hoshikakari',
      category: '现代定式',
      rank: '7级',
      title: '星位小飞挂角（一间低夹）',
      goal: '白棋星位 D6，黑棋小飞挂角 F7，白棋一间低夹 F5 后黑棋怎么稳健应对？',
      sgf: '(;SZ[13]AB[fc][jd]AW[dd][fd]C[白棋一间低夹，黑棋常见稳健跳出或点三三，请点击 D10 点三三！](;B[cc]C[RIGHT 漂亮！现代 AI 最常用的下法：被夹击后直接点三三 C11 抢占角部实地，简明有力！])(;B[dc]C[WRONG 直接在 D11 碰上去太硬，容易被白棋反扳陷入苦战！]))',
    },
  ];

  // 修复第 3 题为严谨的“二路双叫吃/金鸡独立”角部对杀模型
  PRO_PUZZLES[2] = {
    id: 'pro-3-clamp-tesuji',
    category: '手筋对杀',
    rank: '5级',
    title: '二路“夹”吃（封锁角部）',
    goal: '白棋在边角想连成一片逃出，黑先下一招“夹”把白棋彻底吃掉！',
    sgf: '(;SZ[9]AB[ca][da][bc][cc][dc][db][eb]AW[ba][bb][cb][ac]C[黑先夹吃](;B[aa]C[RIGHT 漂亮！A9 一路扑夹，白棋无论粘在 B9 还是逃跑，整块白棋都被封死吃掉！])(;B[ab]C[WRONG 直接从 A8 挡住，白棋顺势跳出来就逃生啦！]))',
  };

  global.GoSGF = {
    parseSGF,
    PRO_PUZZLES,
  };
})(window);
