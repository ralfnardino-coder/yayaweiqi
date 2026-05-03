import { Stone } from "./goEngine";

export interface GameMove {
  x: number;
  y: number;
  color: Stone;
}

export interface GameRecord {
  id: string;
  name: string;
  date: string;
  winner: string;
  moves: GameMove[];
  size: number;
}

export interface Challenge {
  id: string;
  title: string;
  ruleTitle: string;
  ruleContent: string;
  description: string;
  setup: GameMove[];
  solution: { x: number; y: number };
  hint: string;
  category: 'beginner' | 'primary' | 'intermediate' | 'advanced';
}

export interface Level {
  title: string;
  minPoints: number;
  avatar: string;
}

export const LEVELS: Level[] = [
  { title: "启蒙小棋童", minPoints: 0, avatar: "👶" },
  { title: "顽强小竹笋", minPoints: 100, avatar: "🌱" },
  { title: "入门小棋伴", minPoints: 250, avatar: "🧒" },
  { title: "进阶小书童", minPoints: 450, avatar: "📚" },
  { title: "灵动小飞狐", minPoints: 700, avatar: "🦊" },
  { title: "沉稳小黑石", minPoints: 1000, avatar: "🪨" },
  { title: "博学大树王", minPoints: 1400, avatar: "🌳" },
  { title: "芽芽总教头", minPoints: 1900, avatar: "🥋" },
  { title: "棋屋守护者", minPoints: 2500, avatar: "🛡️" },
  { title: "终极围棋大师", minPoints: 3200, avatar: "👑" }
];

export const CHALLENGES: Challenge[] = [
  // 1-3关：认识气
  {
    id: 'c1', category: 'beginner',
    title: '第1关：认识一口气',
    ruleTitle: '什么是“气”？',
    ruleContent: '棋子上下左右相邻的交叉点叫做“气”。',
    description: '黑子现在只有四口气，请点击它右边的那口气（右侧交叉点）。',
    hint: '点击黑子右边的空位 (4, 5)',
    setup: [{ x: 4, y: 4, color: Stone.Black }],
    solution: { x: 4, y: 5 }
  },
  {
    id: 'c2', category: 'beginner',
    title: '第2关：认识两口气',
    ruleTitle: '气位的减少',
    ruleContent: '当某些方向被占据时，棋子的气会减少。',
    description: '黑子上下都被白子堵住了，请点击左边剩下的气。',
    hint: '点击黑子左侧的空位 (4, 3)',
    setup: [
      { x: 4, y: 4, color: Stone.Black },
      { x: 3, y: 4, color: Stone.White }, // Above
      { x: 5, y: 4, color: Stone.White }, // Below
    ],
    solution: { x: 4, y: 3 }
  },
  {
    id: 'c3', category: 'beginner',
    title: '第3关：数三口气',
    ruleTitle: '连接与气',
    ruleContent: '三颗棋子连在一起，气会共用并变多。',
    description: '这三颗横向连接的黑子共有三口气，请点击最右边的气。',
    hint: '点击最右侧黑子右边的交叉点 (4, 6)',
    setup: [
      { x: 4, y: 3, color: Stone.Black },
      { x: 4, y: 4, color: Stone.Black },
      { x: 4, y: 5, color: Stone.Black },
      { x: 3, y: 3, color: Stone.White },
      { x: 3, y: 4, color: Stone.White },
      { x: 3, y: 5, color: Stone.White },
      { x: 5, y: 3, color: Stone.White },
      { x: 5, y: 4, color: Stone.White },
      { x: 5, y: 5, color: Stone.White },
      { x: 4, y: 2, color: Stone.White },
    ],
    solution: { x: 4, y: 6 }
  },

  // 4-5关：叫吃与吃子
  {
    id: 'c4', category: 'beginner',
    title: '第4关：叫吃与提子',
    ruleTitle: '提子的瞬间',
    ruleContent: '填满最后一口气，棋子就会从棋盘上拿走。',
    description: '黑子只剩最后一处逃生路线了，快去堵住它（上方）！',
    hint: '点击黑子上方唯一的空位 (3, 4)',
    setup: [
      { x: 4, y: 4, color: Stone.Black },
      { x: 5, y: 4, color: Stone.White },
      { x: 4, y: 3, color: Stone.White },
      { x: 4, y: 5, color: Stone.White },
    ],
    solution: { x: 3, y: 4 }
  },
  {
    id: 'c5', category: 'beginner',
    title: '第5关：虎口逃生',
    ruleTitle: '什么是虎口？',
    ruleContent: '三面包围只剩一个出口的地方叫虎口，要赶紧逃！',
    description: '黑子陷入了白子的虎口，请点击唯一的逃生口（右侧）。',
    hint: '点击右侧出口 (4, 5)',
    setup: [
      { x: 4, y: 4, color: Stone.Black },
      { x: 3, y: 4, color: Stone.White },
      { x: 5, y: 4, color: Stone.White },
      { x: 4, y: 3, color: Stone.White },
    ],
    solution: { x: 4, y: 5 }
  },

  // 6-7关：连接与分断
  {
    id: 'c6', category: 'primary',
    title: '第6关：连接棋子',
    ruleTitle: '团结合力',
    ruleContent: '把棋子连在一起，气会变多，力量更强。',
    description: '两颗黑子分开了，请点击中间的点让它们合为一体。',
    hint: '点击两子中间的交叉点 (4, 4)',
    setup: [
      { x: 4, y: 3, color: Stone.Black },
      { x: 4, y: 5, color: Stone.Black },
    ],
    solution: { x: 4, y: 4 }
  },
  {
    id: 'c7', category: 'primary',
    title: '第7关：分断对方',
    ruleTitle: '切断联系',
    ruleContent: '阻止对方连成一片，是进攻的第一步。',
    description: '白子正准备连起来，请点击它们的“断点”阻止它们。',
    hint: '点击白子中间的阻断点 (3, 3)',
    setup: [
      { x: 2, y: 3, color: Stone.White },
      { x: 4, y: 3, color: Stone.White },
    ],
    solution: { x: 3, y: 3 }
  },

  // 8-10关：吃子进阶
  {
    id: 'c8', category: 'primary',
    title: '第8关：双叫吃',
    ruleTitle: '一箭双雕',
    ruleContent: '一手棋同时打吃对方两块棋，对方只能救回一处。',
    description: '请点击 (3, 3) 同时打吃上下两颗白子！',
    hint: '落子在两颗白子的中间汇合处 (3, 3)',
    setup: [
      { x: 2, y: 3, color: Stone.White },
      { x: 4, y: 3, color: Stone.White },
      { x: 2, y: 2, color: Stone.Black },
      { x: 2, y: 4, color: Stone.Black },
      { x: 4, y: 2, color: Stone.Black },
      { x: 4, y: 4, color: Stone.Black },
    ],
    solution: { x: 3, y: 3 }
  },
  {
    id: 'c9', category: 'primary',
    title: '第9关：门吃',
    ruleTitle: '关门捉贼',
    ruleContent: '守住对方逃跑的家门口。',
    description: '白子想从中间溜走，请在 (4, 4) 处“关门”堵死它！',
    hint: '落子在白子逃跑路线的正前方 (4, 4)',
    setup: [
      { x: 4, y: 3, color: Stone.White },
      { x: 3, y: 4, color: Stone.Black },
      { x: 5, y: 4, color: Stone.Black },
      { x: 3, y: 3, color: Stone.Black },
      { x: 5, y: 3, color: Stone.Black },
    ],
    solution: { x: 4, y: 4 }
  },
  {
    id: 'c10', category: 'primary',
    title: '第10关：枷吃',
    ruleTitle: '枷锁围困',
    ruleContent: '不紧贴对方，而是虚包围使其无法逃脱。',
    description: '黑子想突围，请在 (3, 4) 处用“枷吃”虚围困住它。',
    hint: '落子在距离白子一步之遥的要点 (3, 4)',
    setup: [
      { x: 3, y: 3, color: Stone.White },
      { x: 2, y: 3, color: Stone.Black },
      { x: 3, y: 2, color: Stone.Black },
      { x: 4, y: 2, color: Stone.Black },
      { x: 2, y: 4, color: Stone.Black },
    ],
    solution: { x: 3, y: 4 }
  },

  // 11-12关：吃子高级
  {
    id: 'c11', category: 'intermediate',
    title: '第11关：征吃',
    ruleTitle: '扭羊头',
    ruleContent: '阶梯式连续打吃，将对手逼向死角。',
    description: '白子试图逃跑，请在 (5, 4) 继续紧逼打吃！',
    hint: '沿着对角线方向持续施压 (5, 4)',
    setup: [
      { x: 4, y: 4, color: Stone.White },
      { x: 3, y: 4, color: Stone.Black },
      { x: 4, y: 3, color: Stone.Black },
      { x: 5, y: 3, color: Stone.Black },
    ],
    solution: { x: 5, y: 4 }
  },
  {
    id: 'c12', category: 'intermediate',
    title: '第12关：接不归',
    ruleTitle: '断后的艺术',
    ruleContent: '让对方即使连上也立刻没气。',
    description: '白棋想连回家，请点在 (2, 2) 让他们“接不归”！',
    hint: '切断两块白子联系的中心点 (2, 2)',
    setup: [
      { x: 1, y: 2, color: Stone.White },
      { x: 3, y: 2, color: Stone.White },
      { x: 2, y: 1, color: Stone.Black },
      { x: 3, y: 1, color: Stone.Black },
      { x: 1, y: 1, color: Stone.Black },
      { x: 2, y: 3, color: Stone.Black },
    ],
    solution: { x: 2, y: 2 }
  },

  // 13-16关：死活概念
  {
    id: 'c13', category: 'intermediate',
    title: '第13关：做眼',
    ruleTitle: '生命的港湾',
    ruleContent: '拥有真眼的棋子更安全。',
    description: '请在正中间 (1, 1) 落子，做出一个真眼。',
    hint: '围住中心那个神圣的交叉点 (1, 1)',
    setup: [
      { x: 0, y: 1, color: Stone.Black },
      { x: 1, y: 0, color: Stone.Black },
      { x: 2, y: 1, color: Stone.Black },
      { x: 1, y: 2, color: Stone.Black },
    ],
    solution: { x: 1, y: 1 }
  },
  {
    id: 'c14', category: 'intermediate',
    title: '第14关：破眼',
    ruleTitle: '拆迁专家',
    ruleContent: '抢占对方做眼的要点。',
    description: '白棋想在这个点做眼，请抢先占据 (4, 4) 破掉它！',
    hint: '落子在白棋包围圈的最核心位置 (4, 4)',
    setup: [
      { x: 3, y: 4, color: Stone.Black },
      { x: 5, y: 4, color: Stone.Black },
      { x: 4, y: 3, color: Stone.Black },
      { x: 4, y: 5, color: Stone.Black },
    ],
    solution: { x: 4, y: 4 }
  },
  {
    id: 'c15', category: 'advanced',
    title: '第15关：活棋练习',
    ruleTitle: '两眼必活',
    ruleContent: '拥有两个独立的真眼，棋子就不会被提。',
    description: '这块棋还需要最后一个眼位，点击 (1, 1) 使之复活！',
    hint: '点击那个唯一的空白交叉点 (1, 1)',
    setup: [
      { x: 0, y: 0, color: Stone.Black }, { x: 0, y: 1, color: Stone.Black }, { x: 0, y: 2, color: Stone.Black },
      { x: 1, y: 2, color: Stone.Black }, { x: 2, y: 2, color: Stone.Black }, { x: 2, y: 1, color: Stone.Black },
      { x: 2, y: 0, color: Stone.Black }, { x: 1, y: 0, color: Stone.Black },
    ],
    solution: { x: 1, y: 1 }
  },
  {
    id: 'c16', category: 'advanced',
    title: '第16关：杀棋练习',
    ruleTitle: '点杀要害',
    ruleContent: '破坏对方所有眼位使其断气。',
    description: '不要让白棋做活！点击 (3, 3) 破掉其关键眼位。',
    hint: '落子在对手眼形的中心 (3, 3)',
    setup: [
      { x: 2, y: 2, color: Stone.Black }, { x: 2, y: 3, color: Stone.Black }, { x: 2, y: 4, color: Stone.Black },
      { x: 3, y: 2, color: Stone.Black }, { x: 4, y: 2, color: Stone.Black }, { x: 4, y: 3, color: Stone.Black },
      { x: 4, y: 4, color: Stone.Black }, { x: 3, y: 4, color: Stone.Black },
    ],
    solution: { x: 3, y: 3 }
  },

  // 17-20关：特殊规则与综合
  {
    id: 'c17', category: 'advanced',
    title: '第17关：认识打劫',
    ruleTitle: '劫争法则',
    ruleContent: '不能立即回提，必须先落子他处。',
    description: '遇到了打劫！请先在右下角 (7, 7) “寻劫”。',
    hint: '由于打劫限制，需先在别处落子 (7, 7)',
    setup: [
      { x: 2, y: 2, color: Stone.Black },
      { x: 2, y: 3, color: Stone.White },
      { x: 1, y: 3, color: Stone.Black },
      { x: 3, y: 3, color: Stone.Black },
      { x: 2, y: 4, color: Stone.Black },
    ],
    solution: { x: 7, y: 7 }
  },
  {
    id: 'c18', category: 'advanced',
    title: '第18关：打二还一',
    ruleTitle: '特殊的提子',
    ruleContent: '提掉两子后对方可回提一子。',
    description: '请在 (2, 2) 处提掉白棋两个子。',
    hint: '点击白棋共用的最后一口气 (2, 2)',
    setup: [
      { x: 1, y: 2, color: Stone.White },
      { x: 2, y: 1, color: Stone.White },
      { x: 3, y: 2, color: Stone.Black },
      { x: 2, y: 3, color: Stone.Black },
      { x: 1, y: 1, color: Stone.Black },
      { x: 3, y: 1, color: Stone.Black },
    ],
    solution: { x: 2, y: 2 }
  },
  {
    id: 'c19', category: 'advanced',
    title: '第19关：做活基础',
    ruleTitle: '角部的魔法',
    ruleContent: '利用边缘只需两手便可成眼。',
    description: '在角落做眼最省力，请点击 (0, 0) 占据角眼。',
    hint: '落子在棋盘最顶角的死角 (0, 0)',
    setup: [
      { x: 0, y: 1, color: Stone.Black },
      { x: 1, y: 0, color: Stone.Black },
    ],
    solution: { x: 0, y: 0 }
  },
  {
    id: 'c20', category: 'advanced',
    title: '第20关：综合大挑战',
    ruleTitle: '小棋圣勋章',
    ruleContent: '综合运用所学，找出唯一的活路。',
    description: '这是最后的考验，请点击 (2, 2) 做出两眼活棋！',
    hint: '落子在这一大块阵地的最中心 (2, 2)',
    setup: [
      { x: 1, y: 1, color: Stone.Black }, { x: 2, y: 1, color: Stone.Black }, { x: 3, y: 1, color: Stone.Black },
      { x: 1, y: 2, color: Stone.Black }, { x: 3, y: 2, color: Stone.Black },
      { x: 1, y: 3, color: Stone.Black }, { x: 2, y: 3, color: Stone.Black }, { x: 3, y: 3, color: Stone.Black },
    ],
    solution: { x: 2, y: 2 }
  }
];
