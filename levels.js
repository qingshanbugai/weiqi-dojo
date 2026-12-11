/**
 * 13 关零断层围棋启蒙教学库（5x5 -> 7x7 -> 9x9）
 * 路径：认识气 -> 连块数气 -> 逃生 -> 粘(连接) -> 断(切断) -> 双打吃 -> 门吃 -> 征子 -> 枷吃 -> 倒扑 -> 做两真眼 -> 识破假眼 -> 打劫
 */
(function (global) {
  const { BLACK, WHITE } = global.GoEngine;

  const LEVELS = [
    {
      id: 'l1-capture',
      title: '第 1 关 · 认识“气”与提子',
      badge: '5×5 入门',
      size: 5,
      goal: '点击白棋最后一口“气”（红点预警处），将它提掉！',
      tip: '棋子上下左右紧邻的交叉点叫做“气”。当白棋只剩 1 口气时，堵住它就能提子。',
      stones: [
        [1, 2, BLACK],
        [2, 1, BLACK],
        [3, 2, BLACK],
        [2, 2, WHITE],
      ],
      steps: [
        {
          expect: [[2, 3]],
          winMsg: '漂亮！你堵住了白棋的最后一口气，成功提子！',
          wrongDemo: {
            msg: '这一手没有堵住白棋的气。看！白棋顺势长出，一口气变成了 3 口气！',
            aiReply: [[2, 3]],
          },
        },
      ],
    },
    {
      id: 'l2-group-liberties',
      title: '第 2 关 · 连块数气',
      badge: '5×5 入门',
      size: 5,
      goal: '3 颗白棋连在一起只剩 1 口气了，找出最后那口气一口气全吃掉！',
      tip: '连在一起的同色棋子是一家人，共享所有的气。把它们最后一口气堵住，整块都会被提走！',
      stones: [
        [1, 2, WHITE],
        [2, 2, WHITE],
        [2, 3, WHITE],
        [0, 2, BLACK],
        [1, 1, BLACK],
        [2, 1, BLACK],
        [3, 2, BLACK],
        [3, 3, BLACK],
        [2, 4, BLACK],
      ],
      steps: [
        {
          expect: [[1, 3]],
          winMsg: '太棒了！你一次提掉了 3 颗连在一起的白棋！',
          wrongDemo: {
            msg: '没有堵住白棋唯一的出口 D4，白棋从那里逃出去变成 3 口气了！',
            aiReply: [[1, 3]],
          },
        },
      ],
    },
    {
      id: 'l3-escape',
      title: '第 3 关 · 绝境逃生',
      badge: '5×5 入门',
      size: 5,
      goal: '黑棋只剩 1 口气了！走哪一步可以长出气来逃生？',
      tip: '己方棋子被叫吃（剩 1 口气）时，往空位延伸“长气”，气数就会立刻变多。',
      stones: [
        [1, 2, WHITE],
        [2, 1, WHITE],
        [3, 2, WHITE],
        [2, 2, BLACK],
      ],
      steps: [
        {
          expect: [[2, 3]],
          winMsg: '成功逃生！两颗黑棋连在一起，气数从 1 口变成了 3 口！',
          wrongDemo: {
            msg: '危险！你没有往外长气，白棋立刻落子把黑棋提掉了！',
            aiReply: [[2, 3]],
          },
        },
      ],
    },
    {
      id: 'l4-connect',
      title: '第 4 关 · 粘（连接保命）',
      badge: '5×5 基础',
      size: 5,
      goal: '左边的黑棋被白棋逼到只剩 1 口气，快和右边小伙伴“粘”起来！',
      tip: '“粘”就是把相邻的两块己方棋子连成一体，一旦连上，气数就会瞬间合并变多！',
      stones: [
        [2, 1, BLACK],
        [2, 3, BLACK],
        [1, 3, BLACK],
        [3, 3, BLACK],
        [2, 4, BLACK],
        [2, 0, WHITE],
        [1, 1, WHITE],
        [3, 1, WHITE],
        [1, 2, WHITE],
        [3, 2, WHITE],
      ],
      steps: [
        {
          expect: [[2, 2]],
          winMsg: '连接成功！两块黑棋合二为一，安全啦！',
          wrongDemo: {
            msg: '哎呀！你没有去连接，白棋立刻冲进来把左边的黑棋提掉了！',
            aiReply: [[2, 2]],
          },
        },
      ],
    },
    {
      id: 'l5-cut',
      title: '第 5 关 · 断（分断吃子）',
      badge: '5×5 基础',
      size: 5,
      goal: '两块白棋想连在一起，一子“断”进去，分而吃之！',
      tip: '“断”是围棋最强硬的攻击！把对方的棋子切开，它们各自为战就容易被吃掉。',
      stones: [
        [1, 2, WHITE],
        [3, 2, WHITE],
        [0, 2, BLACK],
        [1, 1, BLACK],
        [1, 3, BLACK],
      ],
      steps: [
        {
          expect: [[2, 2]],
          winMsg: '漂亮分断！你一子切断白棋联络，顺便直接提掉上面那颗白子！',
          wrongDemo: {
            msg: '犹豫了！白棋抢先一步粘在一起，变成一大块坚固的棋啦！',
            aiReply: [[2, 2]],
          },
        },
      ],
    },
    {
      id: 'l6-double-atari',
      title: '第 6 关 · 双打吃',
      badge: '5×5 手筋',
      size: 5,
      goal: '找出一手棋，同时让两块白棋都只剩 1 口气！',
      tip: '观察两块白棋共同拥有的那一口气，一子落下即可“一石二鸟”。',
      stones: [
        [0, 2, BLACK],
        [1, 1, BLACK],
        [1, 2, WHITE],
        [4, 2, BLACK],
        [3, 1, BLACK],
        [3, 2, WHITE],
      ],
      steps: [
        {
          expect: [[2, 2]],
          aiReply: [1, 3],
          hintAfterReply: '白棋救了上面那块，现在去提掉下面那块白棋吧！',
          wrongDemo: {
            msg: '只叫吃一块是不够的！白棋会顺势连成一块逃跑，试试两块白棋中间的交叉点 C3。',
            aiReply: [[2, 2]],
          },
        },
        {
          expect: [[3, 3]],
          winMsg: '完美双打吃！对方顾此失彼，你稳稳吃掉一子！',
          wrongDemo: {
            msg: '白棋就在下面只剩 1 口气，直接提掉它即可！',
            aiReply: [[3, 3]],
          },
        },
      ],
    },
    {
      id: 'l7-net',
      title: '第 7 关 · 关门打狗（门吃）',
      badge: '7×7 手筋',
      size: 7,
      goal: '白棋想往右下方逃跑，用“门吃”封住它的去路！',
      tip: '不要盲目从背后追着紧气，直接从前方“关门”，让白棋无路可逃。',
      stones: [
        [3, 3, WHITE],
        [2, 3, BLACK],
        [3, 2, BLACK],
        [2, 4, BLACK],
        [3, 5, BLACK],
        [4, 4, BLACK],
      ],
      steps: [
        {
          expect: [[4, 3]],
          aiReply: [1, 1],
          hintAfterReply: '漂亮！白棋已被彻底关在门里，现在点击 E4 收网提子！',
          wrongDemo: {
            msg: '从右边紧气会把白棋逼向下方空旷处，白棋直接冲出去逃跑了！',
            aiReply: [[4, 3]],
          },
        },
        {
          expect: [[3, 4]],
          winMsg: '门吃成功！这就是“关门打狗”的威力！',
          wrongDemo: {
            msg: '白棋已经被困死在门内，直接填掉 E4 最后一口气即可！',
            aiReply: [[3, 4]],
          },
        },
      ],
    },
    {
      id: 'l8-ladder',
      title: '第 8 关 · 征子追击',
      badge: '7×7 手筋',
      size: 7,
      goal: '连续“打吃”白棋，把它一步步赶向右边边界一网打尽！',
      tip: '征子的秘诀：每次打吃都要把白棋逼向你提前接应好的方向，只留给它 1 口气。',
      stones: [
        [3, 4, WHITE],
        [2, 4, BLACK],
        [3, 3, BLACK],
        [4, 5, BLACK],
        [2, 6, BLACK],
      ],
      steps: [
        {
          expect: [[4, 4]],
          aiReply: [3, 5],
          hintAfterReply: '白棋被迫往右逃，继续从上方压住打吃，把它赶向边界！',
          wrongDemo: {
            msg: '如果堵右边，白棋会往下方宽阔地带逃跑，征子就失败了！',
            aiReply: [[4, 4], [3, 5]],
          },
        },
        {
          expect: [[2, 5]],
          aiReply: [3, 6],
          hintAfterReply: '白棋撞到棋盘边界了，最后一口气，收网！',
          wrongDemo: {
            msg: '方向反了！白棋顺势往上逃出，一口气变成 3 口气！',
            aiReply: [[2, 5], [3, 6]],
          },
        },
        {
          expect: [[4, 6]],
          winMsg: '三步征子一网打尽！你已经掌握了围棋最经典的追击战术！',
          wrongDemo: {
            msg: '白棋已经撞墙只剩 1 口气了，直接提掉它！',
            aiReply: [[4, 6]],
          },
        },
      ],
    },
    {
      id: 'l9-geta',
      title: '第 9 关 · 枷吃（空中织网）',
      badge: '7×7 手筋',
      size: 7,
      goal: '白棋想往右上角逃跑，用斜向一格的“枷吃”把它彻底罩住！',
      tip: '不直接贴着对方打吃，而是在它两个逃跑出口的交汇斜点“虚罩”一子，让它左右为难。',
      stones: [
        [3, 3, WHITE],
        [3, 2, BLACK],
        [4, 3, BLACK],
        [1, 3, BLACK],
        [3, 5, BLACK],
        [4, 4, BLACK],
      ],
      steps: [
        {
          expect: [[2, 4]],
          aiReply: [3, 4],
          hintAfterReply: '白棋撞进你的网里只剩 1 口气了，收网提子！',
          wrongDemo: {
            msg: '直接贴着打吃会把白棋赶向另一个方向逃出，试试斜向“虚罩”在 E5！',
            aiReply: [[2, 3], [3, 4]], // 玩家若走 E4(3,4) 则白走 D5(2,3) 逃出；若走别处则白走 E4(3,4) 逃出
          },
        },
        {
          expect: [[2, 3]],
          winMsg: '网开一面却无路可逃，完美枷吃！',
          wrongDemo: {
            msg: '白棋已经被罩死在网中，直接堵住它最后一口气！',
            aiReply: [[2, 3]],
          },
        },
      ],
    },
    {
      id: 'l10-snapback',
      title: '第 10 关 · 倒扑（舍小吃大）',
      badge: '7×7 手筋',
      size: 7,
      goal: '勇敢往白棋“虎口”里送吃 1 子，等它提完再一口气反吃 3 子！',
      tip: '不要怕送子！当对方提完你的子后自己只剩 1 口气时，就能触发“倒扑”反杀。',
      stones: [
        [0, 4, WHITE],
        [0, 5, WHITE],
        [1, 3, WHITE],
        [2, 4, WHITE],
        [0, 3, BLACK],
        [0, 6, BLACK],
        [2, 5, BLACK],
        [1, 6, BLACK],
      ],
      steps: [
        {
          expect: [[1, 4]],
          aiReply: [1, 5],
          hintAfterReply: '白棋提掉了你的弃子，但它自己只剩 1 口气了！立刻反提！',
          wrongDemo: {
            msg: '从右边紧气的话，白棋直接粘在里面连成一片就活了！试试主动扑进左边的点 E6。',
            aiReply: [[1, 4], [1, 5]],
          },
        },
        {
          expect: [[1, 4]],
          winMsg: '漂亮大反转！舍弃 1 子反吃 3 子，这就是“倒扑”的魅力！',
          wrongDemo: {
            msg: '白棋刚才提子的地方就是它最后一口气，直接反提即可！',
            aiReply: [[1, 4]],
          },
        },
      ],
    },
    {
      id: 'l11-two-eyes',
      title: '第 11 关 · 做两个真眼',
      badge: '7×7 死活',
      size: 7,
      goal: '黑棋被白棋重重包围，落一子做出“两个真眼”活棋！',
      tip: '一块棋只要拥有两个独立的“真眼”，对方就永远无法同时堵住两口气，这就是“做活”。',
      stones: [
        [0, 1, BLACK],
        [1, 1, BLACK],
        [1, 2, BLACK],
        [1, 3, BLACK],
        [1, 4, BLACK],
        [1, 5, BLACK],
        [0, 5, BLACK],
        [0, 0, WHITE],
        [1, 0, WHITE],
        [2, 1, WHITE],
        [2, 2, WHITE],
        [2, 3, WHITE],
        [2, 4, WHITE],
        [2, 5, WHITE],
        [1, 6, WHITE],
        [0, 6, WHITE],
      ],
      steps: [
        {
          expect: [[0, 3]],
          winMsg: '做活成功！左右两个“眼”互不相连，白棋永远无法提掉你！',
          wrongDemo: {
            msg: '可惜！走偏了会被白棋“点眼”破掉空间，只剩一个假眼就全军覆没了。',
            aiReply: [[0, 3]],
          },
        },
      ],
    },
    {
      id: 'l12-false-eye',
      title: '第 12 关 · 识破假眼陷阱',
      badge: '7×7 死活',
      size: 7,
      goal: '黑棋看似有两个眼，其实右边的眼是个危险的“假眼”！快补强它！',
      tip: '如果眼角上站着对方的棋子、导致旁边的己方棋子随时会被打吃，这就是“假眼”，必须先连好！',
      stones: [
        [0, 1, BLACK],
        [1, 1, BLACK],
        [1, 2, BLACK],
        [1, 3, BLACK],
        [0, 3, BLACK],
        [1, 4, BLACK],
        [0, 5, BLACK],
        [1, 6, BLACK],
        [2, 6, BLACK],
        // 白棋威胁
        [0, 0, WHITE],
        [1, 0, WHITE],
        [2, 1, WHITE],
        [2, 2, WHITE],
        [2, 3, WHITE],
        [2, 4, WHITE],
        [1, 5, WHITE],
        [2, 5, WHITE],
      ],
      steps: [
        {
          expect: [[0, 6]],
          winMsg: '识破假眼！把右边的孤子连回家，这下两个真眼稳稳做活啦！',
          wrongDemo: {
            msg: '危险！你去填了自己的假眼，白棋立刻从 G7 扑进来把黑棋全杀光了！',
            aiReply: [[0, 6]],
          },
        },
      ],
    },
    {
      id: 'l13-ko',
      title: '第 13 关 · 打劫与消劫',
      badge: '9×9 规则',
      size: 9,
      goal: '先提掉白棋形成“打劫”，看棋盘上的禁着点标记，再粘住消劫！',
      tip: '打劫时，对方不能立刻回提你的禁着点（□ 标记处），必须先在别处“寻劫”。',
      stones: [
        [3, 4, BLACK],
        [5, 4, BLACK],
        [4, 3, BLACK],
        [1, 2, BLACK],
        [4, 4, WHITE],
        [3, 5, WHITE],
        [5, 5, WHITE],
        [4, 6, WHITE],
        [0, 2, WHITE],
        [2, 2, WHITE],
        [1, 1, WHITE],
      ],
      steps: [
        {
          expect: [[4, 5]],
          aiReply: [1, 3], // 真正的叫吃劫材！
          hintAfterReply: '白棋被禁止回提（□ 处），只好去左上角叫吃寻劫。快粘住 E5 消劫锁定胜局！',
          wrongDemo: {
            msg: '白棋正在被叫吃，直接提掉它就能形成打劫！',
            aiReply: [[4, 5]],
          },
        },
        {
          expect: [[4, 4]],
          winMsg: '完美消劫！你已经掌握了围棋全部核心规则与手筋，可以去实战了！',
          wrongDemo: {
            msg: '如果不粘住劫争，白棋下回合就能反提回来！请粘在 □ 标记处 E5 消劫。',
            aiReply: [[4, 4]],
          },
        },
      ],
    },
  ];

  global.GoLevels = LEVELS;
})(window);
