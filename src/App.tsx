/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Users, 
  Trophy, 
  BookOpen, 
  History as HistoryIcon, 
  User as UserIcon,
  Camera as CameraIcon,
  ChevronLeft,
  RotateCcw,
  Undo2,
  Lightbulb,
  Music,
  Volume2,
  VolumeX,
  Home,
  FastForward,
  Check
} from 'lucide-react';
import { GoGame, Stone } from './lib/goEngine';
import { WeiqiAI } from './lib/aiService';
import { WeiqiBoard } from './components/WeiqiBoard';
import { getMentorTip } from './services/aiMentor';

import { GameRecord, CHALLENGES, Challenge, LEVELS } from './lib/constants';

type Page = 'home' | 'modeSelect' | 'difficulty' | 'game' | 'history' | 'profile' | 'tutorial' | 'challenges' | 'replay';

export default function App() {
  const [page, setPage] = useState<Page>('home');
  const [boardSize, setBoardSize] = useState(9);
  const [difficulty, setDifficulty] = useState(1);
  const [isAI, setIsAI] = useState(true);
  const [game, setGame] = useState<GoGame | null>(null);
  
  // Replay & Challenge States
  const [activeReplay, setActiveReplay] = useState<GameRecord | null>(null);
  const [replayStep, setReplayStep] = useState(0);
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null);
  const [challengeCategory, setChallengeCategory] = useState<'beginner' | 'primary' | 'intermediate' | 'advanced'>('beginner');

  const [isChallengeSuccess, setIsChallengeSuccess] = useState(false);
  const [lastCorrectMove, setLastCorrectMove] = useState<{ x: number, y: number } | null>(null);
  
  const [mentorTip, setMentorTip] = useState<string | null>(null);
  const [isMentorLoading, setIsMentorLoading] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [message, setMessage] = useState('黑子先手落子');
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);

  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const stoneSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // 初始化背景音乐 - 选择一个轻快柔和的儿童风格曲目
    bgMusicRef.current = new Audio('https://assets.mixkit.co/music/preview/mixkit-little-idea-182.mp3');
    bgMusicRef.current.loop = true;
    bgMusicRef.current.volume = 0.25; // 调小音量，不影响提示音

    // 初始化落子音效 - 清脆的木头点击声，贴合棋石落座
    stoneSoundRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2048/2048-preview.mp3');
    stoneSoundRef.current.volume = 0.5;

    return () => {
      bgMusicRef.current?.pause();
      bgMusicRef.current = null;
      stoneSoundRef.current = null;
    };
  }, []);

  const toggleMusic = () => {
    if (bgMusicRef.current) {
      if (isPlayingMusic) {
        bgMusicRef.current.pause();
      } else {
        bgMusicRef.current.play().catch(e => console.log("等待用户交互后播放背景音乐"));
      }
      setIsPlayingMusic(!isPlayingMusic);
    }
  };

  const playStoneSound = () => {
    if (stoneSoundRef.current) {
      stoneSoundRef.current.currentTime = 0;
      stoneSoundRef.current.play().catch(() => {});
    }
  };

  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem('yaya_go_stats');
    const defaultStats = { 
      score: 0, 
      wins: 0, 
      level: 0, 
      avatar: "👶", 
      medals: [], 
      completedChallenges: [],
      streak: 0,
      lastLogin: null 
    };
    if (!saved) return defaultStats;
    const parsed = JSON.parse(saved);
    return { ...defaultStats, ...parsed };
  });

  const [showLevelUp, setShowLevelUp] = useState<number | null>(null);

  // Daily Login Bonus
  useEffect(() => {
    const today = new Date().toDateString();
    if (stats.lastLogin !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const wasStreakBoard = stats.lastLogin === yesterday.toDateString();
      const newStreak = wasStreakBoard ? stats.streak + 1 : 1;
      
      let bonus = 20; // Basic daily reward
      if (newStreak === 3) bonus += 30; // 3-day bonus
      
      const newPoints = stats.score + bonus;
      const newLevel = LEVELS.reduce((acc, lvl, idx) => newPoints >= lvl.minPoints ? idx : acc, 0);
      
      if (newLevel > stats.level) setShowLevelUp(newLevel);

      updateStats({ 
        ...stats, 
        lastLogin: today, 
        streak: newStreak, 
        score: newPoints,
        level: newLevel,
        avatar: LEVELS[newLevel].avatar
      });
      setMessage(`🌞 早上好！今日登录奖励 +${bonus} 积分！连续打卡: ${newStreak}天`);
    }
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateStats = (newStats: any) => {
    // Level checking logic
    const currentPoints = newStats.score;
    const calculatedLevel = LEVELS.reduce((acc, lvl, idx) => currentPoints >= lvl.minPoints ? idx : acc, 0);
    
    if (calculatedLevel > newStats.level) {
      setShowLevelUp(calculatedLevel);
      newStats.level = calculatedLevel;
      if (!newStats.avatar || newStats.avatar.length <= 4) { // Only auto-update if it's an emoji avatar
        newStats.avatar = LEVELS[calculatedLevel].avatar;
      }
    }
    
    setStats(newStats);
    localStorage.setItem('yaya_go_stats', JSON.stringify(newStats));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('图片太大了，请上传小于 2MB 的图片哦');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        updateStats({ ...stats, avatar: base64String });
      };
      reader.readAsDataURL(file);
    }
  };

  const [records, setRecords] = useState<GameRecord[]>(() => {
    const saved = localStorage.getItem('yaya_go_records');
    return saved ? JSON.parse(saved) : [];
  });

  const startNewGame = useCallback(() => {
    const newGame = new GoGame(boardSize);
    if (activeChallenge) {
      activeChallenge.setup.forEach(m => newGame.board[m.x][m.y] = m.color);
    }
    setGame(newGame);
    setPage('game');
    setIsChallengeSuccess(false);
    setLastCorrectMove(null);
    setMentorTip(null);
    setMessage(activeChallenge ? activeChallenge.description : '对局开始 - 黑棋先行');
  }, [boardSize, activeChallenge]);

  useEffect(() => {
    if (activeChallenge && page === 'game') {
      startNewGame();
    }
  }, [activeChallenge, startNewGame, page]);

  useEffect(() => {
    if (page === 'game' && isAI && game?.currentTurn === Stone.White && !game.gameOver && !isChallengeSuccess) {
      setIsAIThinking(true);
      const timer = setTimeout(() => {
        const ai = new WeiqiAI(game, Stone.White);
        const move = ai.getMove();
        if (move) {
          const oldBlackCaptures = game.captures[Stone.Black];
          const oldWhiteCaptures = game.captures[Stone.White];
          
          const success = game.placeStone(move.x, move.y, Stone.White);
          if (success) {
            const updatedGame = Object.assign(Object.create(Object.getPrototypeOf(game)), game);
            
            const captureOccurred = updatedGame.captures[Stone.Black] > oldBlackCaptures || 
                                    updatedGame.captures[Stone.White] > oldWhiteCaptures;
                                    
            if (captureOccurred || updatedGame.isBoardFull()) {
              checkWin(updatedGame);
            } else {
              setMessage('白棋落子完成');
            }
            setGame(updatedGame);
          }
        } else {
          setMessage('白棋无路可走，Pass');
        }
        setIsAIThinking(false);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [game?.currentTurn, isAI, page, isChallengeSuccess]);

  const handleMove = (x: number, y: number) => {
    if (!game || isAIThinking || game.gameOver || isChallengeSuccess) return;
    
    // Track old capture counts to detect if this move results in a capture (气数为0)
    const oldBlackCaptures = game.captures[Stone.Black];
    const oldWhiteCaptures = game.captures[Stone.White];

    // Challenge Mode Logic
    if (activeChallenge) {
      if (x === activeChallenge.solution.x && y === activeChallenge.solution.y) {
         // Valid move in challenge
         const updatedGame = game.clone();
         updatedGame.placeStone(x, y, Stone.Black); // Usually player is black in challenges
         
         setLastCorrectMove({ x, y });
         setIsChallengeSuccess(true);
         setGame(updatedGame);
         setMessage("🎉 挑战成功！");
         
         const isFirstTime = !stats.completedChallenges?.includes(activeChallenge.id);
         if (isFirstTime) {
           const newCompleted = [...(stats.completedChallenges || []), activeChallenge.id];
           let bonus = 10; // Base completion
           bonus += 5; // First time bonus
           
           // All 20 cleared bonus
           if (newCompleted.length === CHALLENGES.length) {
             bonus += 80;
             setMessage("🏆 太棒了！完成了所有关卡，通关奖励 +80 积分！");
           }
           
           updateStats({ 
             ...stats, 
             score: stats.score + bonus, 
             completedChallenges: newCompleted
           });
         }
         return;
      } else {
         setMessage("再想想，找气的位置");
         setTimeout(() => setMessage(activeChallenge.description), 1500);
         return;
      }
    }

      const updatedGame = game.clone();
      const success = updatedGame.placeStone(x, y, game.currentTurn);
      
      if (success) {
        if (soundEnabled) playStoneSound();
      
      const captureOccurred = updatedGame.captures[Stone.Black] > oldBlackCaptures || 
                              updatedGame.captures[Stone.White] > oldWhiteCaptures;

      if (captureOccurred || updatedGame.isBoardFull()) {
        setMessage(captureOccurred ? '产生提子（气数归零）！正在计算胜负...' : '棋盘填满！正在计算胜负...');
        setTimeout(() => checkWin(updatedGame), 1000);
      } else {
        // Real-time Defeat detection: Check if opponent has any legal moves left
        const nextMoves = updatedGame.getAllLegalMoves(updatedGame.currentTurn);
        if (nextMoves.length === 0) {
            setMessage(`${updatedGame.currentTurn === Stone.Black ? '黑棋' : '白棋'}已被完全封锁，无路可下！`);
            setTimeout(() => checkWin(updatedGame), 1500);
        } else {
            setMessage(updatedGame.currentTurn === Stone.Black ? '黑子行棋' : '白子行棋');
        }
      }
      setGame(updatedGame);
    } else {
      setMessage('此位置不可落子');
    }
  };

  const checkWin = (currentGame: GoGame) => {
    const scores = currentGame.calculateChineseScore();
    // Thresholds for Black to win under Chinese Rules (including 3.75 stone tax/komi)
    let threshold = 185; // 19x19
    if (currentGame.size === 13) threshold = 89;
    if (currentGame.size === 9) threshold = 45;

    const winnerStone = scores.black >= threshold ? Stone.Black : Stone.White;
    
    const winner = winnerStone === Stone.Black ? '黑棋' : '白棋';
    
    currentGame.gameOver = true;
    currentGame.winner = winnerStone; 

    setMessage(`对局结束！当前黑棋领域: ${scores.black} 子, 白棋领域: ${scores.white} 子 (黑方需${threshold}子胜)`);
    
    // Final point calculation for AI games
    if (isAI) {
      let points = 0;
      if (winnerStone === Stone.Black) {
        points = currentGame.size === 9 ? 15 : 25;
      } else if (scores.black === threshold || Math.abs(scores.black - threshold) < 1) { // Tie condition (simplified)
        points = currentGame.size === 9 ? 5 : 8;
      }
      
      if (points > 0) {
        updateStats({ 
          ...stats, 
          score: stats.score + points, 
          wins: winnerStone === Stone.Black ? stats.wins + 1 : stats.wins 
        });
      }
    }
  };

  const nextChallenge = () => {
    if (!activeChallenge) return;
    setMentorTip(null);
    const currentIndex = CHALLENGES.findIndex(c => c.id === activeChallenge.id);
    if (currentIndex < CHALLENGES.length - 1) {
      setActiveChallenge(CHALLENGES[currentIndex + 1]);
    } else {
      setPage('challenges');
    }
  };

  const handleAskMentor = async () => {
    if (!activeChallenge) return;
    setIsMentorLoading(true);
    setMentorTip(null);
    const tip = await getMentorTip(
      activeChallenge.title,
      activeChallenge.ruleTitle,
      activeChallenge.ruleContent,
      activeChallenge.description
    );
    setMentorTip(tip);
    setIsMentorLoading(false);
  };

  const renderLevelUp = () => (
    <AnimatePresence>
      {showLevelUp !== null && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div 
            initial={{ scale: 0.5, y: 100 }}
            animate={{ scale: 1, y: 0 }}
            className="bg-white rounded-[40px] p-8 max-w-sm w-full text-center border-8 border-macaron-yellow relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-2 bg-macaron-pink" />
            <div className="text-6xl mb-4 animate-bounce">🎊</div>
            <h2 className="text-3xl font-black text-slate-800 mb-2">恭喜晋级！</h2>
            <div className="text-xl font-bold text-macaron-peach mb-6">
              你现在是：{LEVELS[showLevelUp].title}
            </div>
            <div className="w-24 h-24 bg-macaron-yellow/20 rounded-full mx-auto flex items-center justify-center text-5xl mb-6 border-4 border-macaron-yellow">
              {LEVELS[showLevelUp].avatar}
            </div>
            <p className="text-slate-500 font-bold mb-8 italic">
              解锁了全新的卡通形象和更高难度的挑战章节！快去看看吧！🎋
            </p>
            <button 
              onClick={() => setShowLevelUp(null)}
              className="w-full btn-bounce bg-macaron-blue text-blue-900 font-black py-4 rounded-2xl shadow-lg border-2 border-white"
            >
              太棒了！
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const renderStatsHeader = () => {
    const currentLevel = LEVELS[stats.level];
    const nextLevel = LEVELS[stats.level + 1];
    const pointsInCurrentLevel = stats.score - currentLevel.minPoints;
    const pointsNeeded = nextLevel ? nextLevel.minPoints - currentLevel.minPoints : 100;
    const progress = Math.min(100, (pointsInCurrentLevel / pointsNeeded) * 100);
    const pointsToNext = nextLevel ? nextLevel.minPoints - stats.score : 0;

    return (
      <div className="w-full max-w-4xl mx-auto px-4 mt-8 mb-4">
        <div className="bg-white/90 backdrop-blur-md p-3 sm:p-4 rounded-3xl border-2 border-white shadow-sm flex items-center gap-3 sm:gap-4">
          <div 
            onClick={() => setPage('profile')}
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-macaron-yellow flex items-center justify-center text-3xl sm:text-4xl border-2 border-white shadow-md flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
          >
            {stats.avatar.length > 4 ? <img src={stats.avatar} className="w-full h-full object-cover rounded-xl" /> : stats.avatar}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-end mb-1 sm:mb-1.5 px-0.5">
              <span className="text-xs sm:text-sm font-black text-slate-700 truncate">{currentLevel.title}</span>
              {nextLevel && (
                <span className="text-[10px] sm:text-xs font-bold text-slate-400">距离下级还差 {pointsToNext} 积分</span>
              )}
            </div>
            <div className="h-4 sm:h-5 bg-slate-100 rounded-full border border-slate-200 overflow-hidden p-0.5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-macaron-blue to-macaron-peach rounded-full shadow-[inset_0_1px_2px_rgba(255,255,255,0.4)]"
              />
            </div>
          </div>

          <div className="hidden sm:flex flex-col items-center justify-center px-4 border-l-2 border-slate-50">
            <div className="text-lg font-black text-macaron-orange leading-none">{stats.score}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">积分</div>
          </div>
        </div>
      </div>
    );
  };

  const renderHome = () => (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-start min-h-screen gap-6 py-8 px-6 home-gradient overflow-hidden relative"
    >
      {/* Decorative Bubble Background Elements */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-macaron-pink/40 rounded-full blur-2xl animate-pulse" />
      <div className="absolute bottom-20 right-10 w-48 h-48 bg-macaron-blue/30 rounded-full blur-3xl animate-pulse delay-700" />
      <div className="absolute top-1/2 -left-20 w-56 h-56 bg-macaron-yellow/20 rounded-full blur-3xl" />
      
      <div className="text-center flex-1 flex flex-col items-center justify-center relative z-10 w-full max-w-4xl px-4">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-8 w-full">
          <motion.div 
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', damping: 12 }}
            className="w-[120px] h-[120px] flex-shrink-0 rounded-[32px] overflow-hidden bubble-shadow border-4 border-white bg-white"
          >
            <img 
              src="/logo.jpg" 
              alt="芽芽围棋屋 Logo" 
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = "https://images.unsplash.com/photo-1599420186946-7b6fb4e297f0?q=80&w=1000&auto=format&fit=crop";
              }}
            />
          </motion.div>
          <motion.h1 
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="text-5xl md:text-6xl lg:text-7xl font-black text-[#FF85A1] title-3d tracking-tighter leading-tight drop-shadow-sm text-center sm:text-left"
          >
            芽芽围棋屋
          </motion.h1>
        </div>
        
        <div className="bg-emerald-500/10 px-6 sm:px-8 py-2 rounded-full border-2 border-emerald-500/20 mb-4">
          <p className="text-[#567645] font-black text-base sm:text-xl tracking-wider">
             发现你的围棋智慧 🎋
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 w-full max-w-[900px] relative z-10 px-4 mb-8">
        <MenuButton 
          icon={<Play size={32} className="text-emerald-500 fill-emerald-500/20" />} 
          label="人机对弈" 
          bgColor="bg-macaron-green"
          onClick={() => { setIsAI(true); setActiveChallenge(null); setPage('modeSelect'); }} 
        />
        <MenuButton 
          icon={<Users size={32} className="text-indigo-400 fill-indigo-400/20" />} 
          label="双人对弈" 
          bgColor="bg-macaron-blue"
          onClick={() => { setIsAI(false); setActiveChallenge(null); setPage('modeSelect'); }} 
        />
        <MenuButton 
          icon={<Trophy size={32} className="text-orange-400 fill-orange-400/20" />} 
          label="闯关练习" 
          bgColor="bg-macaron-orange"
          onClick={() => setPage('challenges')} 
        />
        <MenuButton 
          icon={<BookOpen size={32} className="text-purple-400 fill-purple-400/20" />} 
          label="围棋小教室" 
          bgColor="bg-macaron-purple"
          onClick={() => { setActiveChallenge(null); setPage('tutorial'); }} 
        />
        <MenuButton 
          icon={<HistoryIcon size={32} className="text-amber-400 fill-amber-400/20" />} 
          label="我的战绩" 
          bgColor="bg-macaron-yellow"
          onClick={() => { setActiveChallenge(null); setPage('history'); }} 
        />
        <MenuButton 
          icon={<UserIcon size={32} className="text-rose-400 fill-rose-400/20" />} 
          label="成长足迹" 
          bgColor="bg-macaron-pink"
          onClick={() => { setActiveChallenge(null); setPage('profile'); }} 
        />
      </div>
      
      <div className="w-full mt-auto relative z-10 pb-4">
        {renderStatsHeader()}
      </div>
    </motion.div>
  );

  const renderModeSelect = () => (
    <div className="max-w-md mx-auto py-12 flex flex-col gap-8">
      <h2 className="text-3xl font-bold text-center text-accent">选择棋盘大小</h2>
      <div className="flex flex-col gap-4">
        {[9, 13, 19].map(size => (
          <button 
            key={size}
            onClick={() => { setBoardSize(size); isAI ? setPage('difficulty') : startNewGame(); }}
            className={`p-6 rounded-3xl text-xl font-bold transition-all ${boardSize === size ? 'bg-primary text-accent border-4 border-accent' : 'bg-white border-2 border-slate-200'}`}
          >
            {size} x {size} {size === 19 ? '标准棋盘' : '入门棋盘'}
          </button>
        ))}
      </div>
      <button onClick={() => setPage('home')} className="flex items-center justify-center gap-2 text-slate-400 font-bold"><ChevronLeft /> 返回</button>
    </div>
  );

  const renderDifficulty = () => (
    <div className="max-w-md mx-auto py-12 flex flex-col gap-6">
      <h2 className="text-3xl font-bold text-center text-accent">挑战哪位小老师？</h2>
      <div className="grid grid-cols-1 gap-4">
        {['👶 入门 · 温柔小芽', '🌱 初级 · 勇敢小竹', '🌾 中级 · 专注大树', '🌳 专家 · 智慧森林'].map((label, i) => (
          <button 
            key={i}
            onClick={() => { setDifficulty(i); startNewGame(); }}
            className="p-6 bg-white rounded-3xl border-2 border-slate-200 hover:border-primary hover:bg-emerald-50 transition-all font-bold text-lg text-left pl-10"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderGame = () => {
    if (!game) return null;
    return (
      <div className="max-w-5xl mx-auto py-2 px-4 flex flex-col items-center min-h-screen">
        <div className="w-full flex-1 flex flex-col lg:flex-row gap-6 items-center lg:items-start">
          <div className="flex-1 w-full max-w-2xl">
            <div className="flex bg-white/60 backdrop-blur-sm p-1 rounded-2xl border border-secondary/20 mb-4 gap-1.5 sm:gap-2">
              <div className={`flex-1 flex items-center justify-center gap-1 sm:gap-2 py-2 rounded-xl transition-all ${game.currentTurn === Stone.Black ? 'bg-macaron-blue shadow-md scale-[1.02] border-2 border-blue-200/50' : 'text-slate-400 bg-white/20'}`}>
                <span className={`text-[10px] sm:text-xs font-black tracking-tight px-1.5 py-0.5 rounded-lg ${game.currentTurn === Stone.Black ? 'bg-white/40 text-blue-900 shadow-sm' : 'bg-slate-50'}`}>黑棋</span>
                <span className="text-base sm:text-lg md:text-xl font-black text-slate-800">{game.captures[Stone.Black]}</span>
              </div>
              <div className={`flex-1 flex items-center justify-center gap-1 sm:gap-2 py-2 rounded-xl transition-all ${game.currentTurn === Stone.White ? 'bg-macaron-green shadow-md scale-[1.02] border-2 border-green-200/50' : 'text-slate-400 bg-white/20'}`}>
                <span className={`text-[10px] sm:text-xs font-black tracking-tight px-1.5 py-0.5 rounded-lg ${game.currentTurn === Stone.White ? 'bg-white/40 text-emerald-900 shadow-sm' : 'bg-slate-50'}`}>白棋</span>
                <span className="text-base sm:text-lg md:text-xl font-black text-slate-800">{game.captures[Stone.White]}</span>
              </div>
              <div className="flex-1 flex items-center justify-center gap-1 sm:gap-2 py-2 rounded-xl bg-macaron-pink/40 border border-pink-200/40 text-rose-900/80">
                <span className="text-[10px] sm:text-xs font-black tracking-tight bg-white/40 px-1.5 py-0.5 rounded-lg shadow-sm">步数</span>
                <span className="text-base sm:text-lg md:text-xl font-black">{game.totalPlaced}</span>
              </div>
            </div>

            <div className="w-full aspect-square max-w-[min(100%,calc(100vh-350px))] mx-auto relative group">
              {/* Cartoon Companion */}
              <div className="absolute -top-12 -right-8 sm:-top-16 sm:-right-12 w-24 sm:w-32 z-10 pointer-events-none drop-shadow-xl animate-float">
                <div className="bg-white p-2 rounded-full border-4 border-macaron-yellow shadow-lg relative">
                   <div className="text-4xl sm:text-5xl text-center">{LEVELS[stats.level].avatar}</div>
                   <div className="absolute -bottom-1 -left-1 bg-macaron-pink w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 border-white flex items-center justify-center text-[10px] sm:text-xs">👋</div>
                </div>
              </div>
              <WeiqiBoard game={game} onMove={handleMove} disabled={isAIThinking || game.gameOver || isChallengeSuccess} highlightPoint={lastCorrectMove} />
            </div>

            <div className="mt-6 sm:mt-10 flex flex-wrap gap-2.5 sm:gap-4 justify-center items-center w-full px-2">
              <GameAction 
                icon={<Undo2 size={18}/>} 
                label="悔棋" 
                bgColor="bg-macaron-pink"
                onClick={() => { 
                  game.undo(); 
                  setGame(game.clone());
                  setMessage('已悔棋');
              }} />
              <GameAction 
                icon={<RotateCcw size={18}/>} 
                label="重开" 
                bgColor="bg-macaron-blue"
                onClick={startNewGame} 
              />
              {activeChallenge && (
                <GameAction 
                  icon={isMentorLoading ? <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" /> : <UserIcon size={18}/>} 
                  label="问问芽芽" 
                  bgColor="bg-macaron-purple"
                  onClick={handleAskMentor} 
                />
              )}
              <GameAction 
                icon={<Lightbulb size={18}/>} 
                label="提示" 
                bgColor="bg-macaron-yellow"
                onClick={() => setMessage(activeChallenge?.hint || '建议观察整片棋局的气')} 
              />
              <GameAction 
                icon={<Home size={18}/>} 
                label="返回" 
                bgColor="bg-macaron-green"
                onClick={() => setPage('home')} 
              />
            </div>
          </div>

        <div className="w-full lg:w-80 flex flex-col gap-4 text-left">
          <div className="bg-white p-6 rounded-3xl border-2 border-primary paper-shadow min-h-[250px]">
             <h3 className="text-xl font-bold text-accent mb-4 border-b-2 border-emerald-50 pb-2">
               {activeChallenge ? '🧩 闯关规则' : '棋局助手'}
             </h3>
             
             {activeChallenge && (
               <div className="mb-4 bg-secondary/10 p-4 rounded-2xl border border-secondary/30">
                  <h4 className="font-bold text-accent mb-1 flex items-center gap-2">
                    <BookOpen size={16} /> {activeChallenge.ruleTitle}
                  </h4>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    {activeChallenge.ruleContent}
                  </p>
               </div>
             )}

             {mentorTip && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-4 bg-primary/10 p-4 rounded-2xl border-2 border-primary/30 relative"
                >
                  <div className="absolute -top-3 -right-2 text-2xl">🌱</div>
                  <h4 className="font-bold text-emerald-700 text-sm mb-1">芽芽小贴士:</h4>
                  <p className="text-xs text-emerald-800 font-medium leading-relaxed">
                    {mentorTip}
                  </p>
                </motion.div>
              )}

             <div className="flex items-center gap-2 mb-4">
               {isAIThinking ? (
                 <>
                   <div className="w-4 h-4 bg-primary rounded-full animate-bounce" />
                   <span className="font-bold text-slate-400">白棋正在思考...</span>
                 </>
               ) : (
                 <span className={`font-bold ${game.gameOver || isChallengeSuccess ? 'text-rose-500' : 'text-emerald-600'}`}>{message}</span>
               )}
             </div>

             {isChallengeSuccess && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-emerald-500 text-white p-6 rounded-3xl text-center shadow-lg mb-4"
                >
                  <div className="text-3xl mb-2">🎉</div>
                  <h4 className="text-xl font-bold mb-3">恭喜你，挑战成功！</h4>
                  <button 
                    onClick={nextChallenge}
                    className="w-full bg-white text-emerald-600 font-bold py-3 rounded-2xl hover:bg-emerald-50 transition-colors shadow-sm"
                  >
                    进入下一关
                  </button>
                </motion.div>
              )}
             
             {game.gameOver ? (
               <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-left">
                  <h4 className="font-bold text-amber-800 mb-2 text-center">胜负已分 (中国规则)</h4>
                  <div className="flex justify-between text-sm mb-1 px-2">
                    <span>黑棋总领域:</span>
                    <span className="font-bold">{game.calculateChineseScore().black} 子</span>
                  </div>
                  <div className="flex justify-between text-sm mb-1 px-2">
                    <span>白棋总领域:</span>
                    <span className="font-bold">{game.calculateChineseScore().white} 子</span>
                  </div>
                  <div className="text-xs text-slate-400 mb-2 italic text-center">
                    *黑棋需 {game.size === 19 ? 185 : game.size === 13 ? 89 : 45} 子及以上获胜
                  </div>
                  <div className="font-bold text-lg text-rose-500 text-center border-t border-amber-100 pt-2 mt-2">
                    {game.winner === Stone.Black ? "黑方胜" : "白方胜"}
                  </div>
               </div>
             ) : (
               <div className="text-sm text-slate-500 leading-relaxed bg-emerald-50 rounded-2xl p-4 italic">
                  {activeChallenge ? (
                    <div className="text-xs text-primary font-bold text-center px-2 animate-pulse">
                      🚩 观察上面的规则，找到关键点！
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 italic text-center px-2">
                      {"当地盘填满 75% 或无路可走时将提前结算胜负。"}
                    </div>
                  )}
               </div>
             )}
          </div>
          
          <div className="bg-white p-4 rounded-3xl border border-slate-100 flex justify-around shadow-sm">
            <button 
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) playStoneSound();
              }} 
              className={`p-3 rounded-2xl transition-all duration-300 ${soundEnabled ? 'text-macaron-peach bg-macaron-peach/10 scale-110' : 'text-slate-300 bg-slate-50'}`}
              title="播放落子音"
            >
              <Volume2 size={24} />
            </button>
            <button 
              onClick={toggleMusic} 
              className={`p-3 rounded-2xl transition-all duration-300 ${isPlayingMusic ? 'text-macaron-blue bg-macaron-blue/10 animate-spin-slow scale-110 shadow-inner' : 'text-slate-300 bg-slate-50'}`}
              title={isPlayingMusic ? "暂停背景音乐" : "播放背景音乐"}
            >
              <Music size={24} />
            </button>
          </div>
        </div>
      </div>
      <div className="w-full mt-auto">
        {renderStatsHeader()}
      </div>
    </div>
  );
};

  const renderProfile = () => {
    const currentLevel = LEVELS[stats.level];
    const nextLevel = LEVELS[stats.level + 1];
    const pointsToLevelStart = currentLevel.minPoints;
    const pointsInLevel = stats.score - pointsToLevelStart;
    const pointsNeeded = nextLevel ? nextLevel.minPoints - pointsToLevelStart : 100;
    const progress = Math.min(100, (pointsInLevel / pointsNeeded) * 100);

    return (
      <div className="max-w-2xl mx-auto py-8 px-4 flex flex-col items-center min-h-screen">
        <div className="w-full flex-1">
          <div className="w-full bg-white p-6 sm:p-10 rounded-[48px] border-4 border-white shadow-xl text-center relative overflow-hidden mt-4">
            <div className="absolute top-0 right-0 w-32 h-32 bg-macaron-yellow/10 rounded-full -mr-16 -mt-16 sm:w-48 sm:h-48 sm:-mr-24 sm:-mt-24" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-macaron-blue/10 rounded-full -ml-16 -mb-16 sm:w-48 sm:h-48 sm:-ml-24 sm:-mb-24" />
            
            <div className="relative inline-block mb-8">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleAvatarUpload} 
                className="hidden" 
                accept="image/*"
              />
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-32 h-32 sm:w-44 sm:h-44 bg-macaron-yellow rounded-[40px] flex items-center justify-center border-4 border-white shadow-xl mx-auto group overflow-hidden relative cursor-pointer hover:scale-105 transition-transform active:scale-95"
              >
                {stats.avatar.length > 4 ? (
                  <img src={stats.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-6xl sm:text-7xl drop-shadow-md">{stats.avatar}</span>
                )}
                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <div className="bg-white/90 p-2 rounded-full">
                    <CameraIcon size={24} className="text-accent" />
                  </div>
                </div>
              </div>
              
              <div className="absolute -bottom-2 -right-2 bg-macaron-peach text-white p-3 rounded-2xl border-4 border-white shadow-lg animate-bounce-slow">
                <Trophy size={20} />
              </div>
            </div>
            
            <h2 className="text-3xl sm:text-4xl font-black text-rose-400 mb-2 tracking-tight">我的成长之路</h2>
            <div className="text-slate-400 font-black mb-10 italic tracking-wider bg-slate-50 inline-block px-6 py-2 rounded-2xl border border-slate-100">
              {currentLevel.title}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-10 px-2 sm:px-0">
              <div className="bg-macaron-blue/20 p-5 rounded-[32px] border-2 border-white shadow-sm group hover:scale-[1.02] transition-transform">
                  <div className="text-3xl font-black text-blue-600 mb-1">{stats.score}</div>
                  <div className="text-[10px] sm:text-xs font-black text-blue-800/60 uppercase tracking-widest">累计积分</div>
              </div>
              <div className="bg-macaron-peach/20 p-5 rounded-[32px] border-2 border-white shadow-sm group hover:scale-[1.02] transition-transform">
                  <div className="text-3xl font-black text-rose-600 mb-1">{stats.wins}</div>
                  <div className="text-[10px] sm:text-xs font-black text-rose-800/60 uppercase tracking-widest">获胜次数</div>
              </div>
            </div>

            <div className="bg-slate-50 p-6 sm:p-8 rounded-[40px] border-2 border-slate-100 text-left mb-10">
              <div className="flex justify-between items-center mb-4">
                  <h4 className="font-black text-slate-700">下一级：{nextLevel?.title || '最高级'}</h4>
                  <span className="text-xs font-bold text-macaron-peach bg-white px-2 py-1 rounded-lg border border-macaron-peach/20">
                    {nextLevel ? `还差 ${nextLevel.minPoints - stats.score} 分` : '已达最高级'}
                  </span>
              </div>
              <div className="h-6 bg-white rounded-full border-2 border-slate-100 overflow-hidden p-1 shadow-inner">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-gradient-to-r from-macaron-blue to-macaron-peach rounded-full"
                  />
              </div>
              <p className="mt-4 text-xs text-slate-400 font-medium text-center">
                坚持对弈和完成挑战，每天坚持打卡，晋级围棋大师！🎋
              </p>
            </div>

            <button 
              onClick={() => setPage('home')} 
              className="w-full btn-bounce bg-macaron-green text-emerald-900 font-black py-4 rounded-3xl shadow-lg border-2 border-white text-lg tracking-wide"
            >
              返回主页
            </button>
          </div>
        </div>
        <div className="w-full mt-auto">
          {renderStatsHeader()}
        </div>
      </div>
    );
  };

  const renderHistory = () => (
    <div className="max-w-3xl mx-auto py-12 px-6">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-4xl font-bold text-accent">📜 我的战绩</h2>
        <button onClick={() => setPage('home')} className="p-3 bg-white rounded-full paper-shadow"><ChevronLeft /></button>
      </div>
      
      <div className="flex flex-col gap-4">
        {records.length === 0 ? (
           <div className="bg-white p-12 rounded-[40px] text-center border-2 border-slate-100 text-slate-400 font-bold">
              还没有对局记录呢，快去下一局吧！
           </div>
        ) : (
          records.map(record => (
            <div key={record.id} className="bg-white p-6 rounded-3xl border-2 border-white paper-shadow flex justify-between items-center hover:border-primary transition-all">
               <div>
                  <h4 className="text-xl font-bold text-slate-700">{record.name}</h4>
                  <p className="text-sm text-slate-400 font-bold">{record.date} · {record.moves.length}步</p>
               </div>
               <div className="flex items-center gap-4">
                  <span className={`px-4 py-1 rounded-full text-sm font-bold ${record.winner === '黑棋' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {record.winner}胜
                  </span>
                  <button 
                    onClick={() => {
                       const replayGame = new GoGame(record.size);
                       setGame(replayGame);
                       setActiveReplay(record);
                       setReplayStep(0);
                       setPage('replay');
                    }}
                    className="p-3 bg-primary/10 text-primary rounded-2xl hover:bg-primary hover:text-white transition-all"
                  >
                    <FastForward size={24} />
                  </button>
               </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderReplay = () => {
    if (!activeReplay || !game) return null;
    return (
      <div className="max-w-4xl mx-auto py-12 px-6 flex flex-col lg:flex-row gap-8 items-center">
        <div className="flex-1 w-full max-w-xl">
           <div className="mb-6 flex justify-between items-center bg-white p-4 rounded-3xl paper-shadow">
              <h3 className="text-2xl font-bold text-accent">{activeReplay.name} 复盘</h3>
              <div className="px-4 py-1 bg-secondary/20 text-accent rounded-full font-bold">第 {replayStep} / {activeReplay.moves.length} 步</div>
           </div>
           <WeiqiBoard game={game} onMove={() => {}} disabled={true} />
           <div className="mt-8 flex justify-center gap-4">
              <button 
                onClick={() => {
                  if (replayStep > 0) {
                     game.undo();
                     setReplayStep(replayStep - 1);
                     setGame(Object.assign(Object.create(Object.getPrototypeOf(game)), game));
                  }
                }}
                className="w-16 h-16 bg-white rounded-2xl paper-shadow flex items-center justify-center text-slate-400 disabled:opacity-30"
                disabled={replayStep === 0}
              >
                <ChevronLeft size={32} />
              </button>
              <button 
                onClick={() => {
                  if (replayStep < activeReplay.moves.length) {
                     const move = activeReplay.moves[replayStep];
                     game.placeStone(move.x, move.y, move.color);
                     setReplayStep(replayStep + 1);
                     setGame(Object.assign(Object.create(Object.getPrototypeOf(game)), game));
                  }
                }}
                className="w-16 h-16 bg-white rounded-2xl paper-shadow flex items-center justify-center text-primary disabled:opacity-30"
                disabled={replayStep === activeReplay.moves.length}
              >
                <FastForward size={32} />
              </button>
              <button 
                onClick={() => setPage('history')}
                className="w-16 h-16 bg-rose-50 rounded-2xl paper-shadow flex items-center justify-center text-rose-500"
              >
                <Home size={32} />
              </button>
           </div>
        </div>
      </div>
    );
  };

  const renderChallenges = () => (
    <div className="max-w-4xl mx-auto py-12 px-6">
       <div className="flex justify-between items-center mb-8">
          <h2 className="text-4xl font-bold text-accent">🧩 棋理闯关</h2>
          <button onClick={() => setPage('home')} className="p-3 bg-white rounded-full paper-shadow"><ChevronLeft /></button>
       </div>

       <div className="bg-emerald-50 p-6 rounded-[32px] mb-8 border-2 border-emerald-100 flex items-center gap-4">
          <div className="text-4xl">🏅</div>
          <div>
            <h4 className="font-bold text-emerald-800">学习进度</h4>
            <p className="text-sm text-emerald-600 font-bold">每通过一关，都能获得 10 积分奖励！</p>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHALLENGES.map((challenge, idx) => {
             const isCompleted = stats.completedChallenges?.includes(challenge.id);
             // Macaron color palette for levels
             const bgColors = ['bg-rose-50', 'bg-sky-50', 'bg-amber-50', 'bg-emerald-50', 'bg-indigo-50', 'bg-orange-50'];
             const borderColors = ['border-rose-200', 'border-sky-200', 'border-amber-200', 'border-emerald-200', 'border-indigo-200', 'border-orange-200'];
             const colorIdx = idx % bgColors.length;

             return (
               <button 
                 key={challenge.id}
                 onClick={() => {
                   const cg = new GoGame(9);
                   challenge.setup.forEach(m => cg.board[m.x][m.y] = m.color);
                   setGame(cg);
                   setActiveChallenge(challenge);
                   setMessage(challenge.description);
                   setPage('game');
                 }}
                 className={`p-6 rounded-[32px] border-2 paper-shadow flex items-center gap-6 group hover:translate-y-[-4px] active:translate-y-0 transition-all text-left ${isCompleted ? 'bg-white border-primary/20 opacity-90' : `${bgColors[colorIdx]} ${borderColors[colorIdx]}`}`}
               >
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black transition-transform ${isCompleted ? 'bg-primary text-white shadow-lg' : 'bg-white/80 text-accent group-hover:scale-110'}`}>
                     {isCompleted ? <Trophy size={32} /> : idx + 1}
                  </div>
                  <div className="flex-1">
                     <h4 className="text-lg font-bold text-slate-700">{challenge.title}</h4>
                     <p className={`text-xs font-medium ${isCompleted ? 'text-primary' : 'text-slate-400'}`}>
                       {isCompleted ? '已通关，得 10 积分' : challenge.hint}
                     </p>
                  </div>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isCompleted ? 'text-primary bg-primary/10' : 'text-slate-300 bg-white/50'}`}>
                     {isCompleted ? <Check size={24} strokeWidth={3} /> : <Play size={20} fill="currentColor" />}
                  </div>
               </button>
             );
          })}
       </div>
    </div>
  );

  return (
    <div className="min-h-screen relative pb-20">
      <div className="absolute inset-0 bg-[radial-gradient(#dcfce7_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none" />
      
      <main className="relative z-10 container mx-auto">
        <AnimatePresence mode="wait">
          {page === 'home' && renderHome()}
          {page === 'modeSelect' && <motion.div key="mode" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>{renderModeSelect()}</motion.div>}
          {page === 'difficulty' && <motion.div key="diff" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>{renderDifficulty()}</motion.div>}
          {page === 'game' && <motion.div key="game" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{renderGame()}</motion.div>}
          {page === 'profile' && <motion.div key="profile" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }}>{renderProfile()}</motion.div>}
          {page === 'history' && <motion.div key="history" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{renderHistory()}</motion.div>}
          {page === 'replay' && <motion.div key="replay" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{renderReplay()}</motion.div>}
          {page === 'challenges' && <motion.div key="chall" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>{renderChallenges()}</motion.div>}
          {page === 'tutorial' && (
             <div className="max-w-2xl mx-auto py-12 px-6 bg-white rounded-[40px] paper-shadow border-4 border-secondary mt-12 mb-20 text-left">
               <div className="flex justify-between items-center mb-6">
                 <h2 className="text-3xl font-bold text-accent">📚 芽芽围棋小教室</h2>
                 <button onClick={() => setPage('home')} className="p-2 hover:bg-slate-100 rounded-full"><ChevronLeft /></button>
               </div>
               
               <div className="space-y-8 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar font-medium">
                 <section>
                   <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                     <span className="w-2 h-6 bg-emerald-500 rounded-full" /> 一、棋具基础规则
                   </h3>
                   <ul className="space-y-2 text-slate-600">
                     <li>• <b>标准棋盘：</b>19 路×19 路，共361 个交叉点，棋子只能下在交叉点上。</li>
                     <li>• <b>棋子：</b>黑白两方，黑先白后，轮流落子，不能连选。</li>
                     <li>• <b>落子无悔：</b>一旦放下，不能移动、反悔。</li>
                   </ul>
                 </section>

                 <section>
                   <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                     <span className="w-2 h-6 bg-emerald-500 rounded-full" /> 二、气、死活与提子
                   </h3>
                   <ul className="space-y-2 text-slate-600">
                     <li>• <b>气：</b>棋子上下左右相邻空点。斜线不算。</li>
                     <li>• <b>提子：</b>棋子没气必须立刻从棋盘拿走，成为“死子”。</li>
                     <li>• <b>活棋：</b>必须做出两只独立真眼才算永远的活棋。</li>
                     <li>• <b>假眼：</b>看着像眼但能被攻破，不算活。</li>
                     <li>• <b>双活：</b>双方共用公气，谁下谁吃亏，全算活棋。</li>
                   </ul>
                 </section>

                 <section>
                   <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                     <span className="w-2 h-6 bg-emerald-500 rounded-full" /> 三、禁着点规则
                   </h3>
                   <ul className="space-y-2 text-slate-600">
                     <li>• <b>自杀禁止：</b>落子后自己立刻没气且不能吃对方，此点不能下。</li>
                     <li>• <b>例外：</b>若落子能吃掉对方让自己有气，则可以下。</li>
                   </ul>
                 </section>

                 <section>
                   <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                     <span className="w-2 h-6 bg-emerald-500 rounded-full" /> 四、打劫规则
                   </h3>
                   <ul className="space-y-2 text-slate-600">
                     <li>• <b>禁止即提：</b>对方刚提你一子，不能马上原位提回。</li>
                     <li>• <b>隔回落子：</b>必须在别处下一手后，再提回。防止循环无限。</li>
                   </ul>
                 </section>

                 <section>
                   <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                     <span className="w-2 h-6 bg-emerald-500 rounded-full" /> 五、终局结束
                   </h3>
                   <ul className="space-y-2 text-slate-600">
                     <li>• <b>中盘认输：</b>一方主动认输，棋局结束。</li>
                     <li>• <b>自然终局：</b>双方连续停招（Pass）两次，开始结算。</li>
                   </ul>
                 </section>

                 <section>
                   <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                     <span className="w-2 h-6 bg-emerald-500 rounded-full" /> 六、胜负计算 (中国数子)
                   </h3>
                   <ul className="space-y-2 text-slate-600">
                     <li>• <b>子空皆地：</b>最终领土 = 活棋数量 + 围住的空点。</li>
                     <li>• <b>贴子：</b>黑棋先手需贴 3.75 子。</li>
                     <li>• <b>胜标：</b>黑棋需 185 子胜，白棋需 177 子胜。无和棋。</li>
                   </ul>
                 </section>

                 <section>
                   <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                     <span className="w-2 h-6 bg-emerald-500 rounded-full" /> 七、特殊与判负规则
                   </h3>
                   <ul className="space-y-2 text-slate-600">
                     <li>• <b>让子棋：</b>新手可提前摆放 2-9 子以平衡实力。</li>
                     <li>• <b>收单官：</b>中国规则零星空点也要走完，计入地盘。</li>
                     <li>• <b>判负：</b>超时、悔棋、扰乱秩序、违规落子等可直接判负。</li>
                   </ul>
                 </section>
               </div>

               <button onClick={() => setPage('home')} className="mt-8 w-full btn-bounce bg-primary text-accent font-bold py-4 rounded-3xl shadow-lg border-b-4 border-accent">
                 我学会了，去闯关！
               </button>
             </div>
          )}
        </AnimatePresence>
      </main>
      
      {renderLevelUp()}
      <div className="fixed inset-0 bg-[radial-gradient(#dcfce7_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none -z-10" />
    </div>
  );
}

function MenuButton({ icon, label, onClick, bgColor }: { icon: React.ReactNode, label: string, onClick: () => void, bgColor: string }) {
  return (
    <motion.button 
      whileHover={{ y: -8, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={`bubble-shadow flex flex-col items-center justify-center p-5 sm:p-6 md:p-8 gap-3 sm:gap-4 rounded-[56px] transition-all ${bgColor} border-2 border-white active:brightness-95`}
    >
      <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 flex items-center justify-center bg-white rounded-2xl md:rounded-3xl shadow-sm border-2 border-white">
        {icon}
      </div>
      <span className="font-black text-[#5C4D66] text-base sm:text-lg md:text-xl tracking-tight whitespace-nowrap">{label}</span>
    </motion.button>
  );
}

function GameAction({ icon, label, onClick, bgColor = "bg-white" }: { icon: React.ReactNode, label: string, onClick: () => void, bgColor?: string }) {
  return (
    <button 
      onClick={onClick}
      className={`btn-bounce flex items-center gap-2 px-5 py-3 ${bgColor} text-slate-700 font-black rounded-2xl border-2 border-white shadow-sm paper-shadow hover:brightness-105 active:scale-95 transition-all text-sm sm:text-base`}
    >
      <div className="flex-shrink-0">{icon}</div> 
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

