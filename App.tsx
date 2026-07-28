/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useEffect, useState } from 'react';
import DinoGame from './components/DinoGame';
import SquatRunner from './components/SquatRunner';
import FlappyGlider from './components/FlappyGlider';
import PunchBoxer from './components/PunchBoxer';
import FruitSlasher from './components/FruitSlasher';
import GoalKeeper from './components/GoalKeeper';
import JumpingJackStar from './components/JumpingJackStar';
import PlankRunner from './components/PlankRunner';
import SkiSlalom from './components/SkiSlalom';
import BasketballDunk from './components/BasketballDunk';
import JumpRope from './components/JumpRope';
import LaserDodge from './components/LaserDodge';
import ArcadeExtraGame from './components/ArcadeExtraGame';
import GamesHub, { GameId, GAMES_LIST } from './components/GamesHub';
import { PlayerNameModal } from './components/PlayerNameModal';
import { Leaderboard } from './components/Leaderboard';
import { WeeklyCalorieChart } from './components/WeeklyCalorieChart';
import { DailyAIFitnessTip } from './components/DailyAIFitnessTip';
import { AchievementsBadge } from './components/AchievementsBadge';
import { PowerPointPresentation } from './components/PowerPointPresentation';
import { CameraSettingsModal } from './components/CameraSettingsModal';
import { VideoTutorialModal } from './components/VideoTutorialModal';
import { WarmupModal } from './components/WarmupModal';
import { ShareAchievementModal } from './components/ShareAchievementModal';
import { EnergyPlaylist } from './components/EnergyPlaylist';
import { WorkoutRecoveryAssistant } from './components/WorkoutRecoveryAssistant';
import { WeeklyWorkoutSummary } from './components/WeeklyWorkoutSummary';
import { FitnessCoachChat } from './components/FitnessCoachChat';
import { ApkGuideModal } from './components/ApkGuideModal';
import { PlayerProfile, LeaderboardEntry } from './types';
import { getLeaderboard, getPlayerProfile, savePlayerProfile, saveScoreToLeaderboard, syncOfflinePendingScores } from './utils/leaderboard';
import { Trophy, User, Camera, Flame, Zap, Edit3, Award, Sparkles, RefreshCw, Activity, Lock, Dumbbell, ShieldCheck, ArrowLeft, Grid, TrendingUp, Medal, Presentation, Sliders, HelpCircle, WifiOff, Wifi, Download, Smartphone, HardDriveCheck, Sun, Moon, Share2 } from 'lucide-react';

export type ActiveTabState = 'catalog' | 'analytics' | 'achievements' | 'presentation' | 'leaderboard' | GameId;

const App: React.FC = () => {
    const [player, setPlayer] = useState<PlayerProfile | null>(null);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [isCameraSettingsOpen, setIsCameraSettingsOpen] = useState<boolean>(false);
    const [isVideoTutorialOpen, setIsVideoTutorialOpen] = useState<boolean>(false);
    const [isWarmupOpen, setIsWarmupOpen] = useState<boolean>(false);
    const [isApkGuideOpen, setIsApkGuideOpen] = useState<boolean>(false);
    const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
    const [shareAchievementData, setShareAchievementData] = useState<{
        title: string;
        value: string;
        subtitle: string;
        icon: string;
    } | undefined>(undefined);
    const [pendingGameId, setPendingGameId] = useState<GameId | null>(null);

    const handleOpenShareModal = (achievement?: { title: string; value: string; subtitle: string; icon: string; }) => {
        setShareAchievementData(achievement);
        setIsShareModalOpen(true);
    };
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
    const [activeTab, setActiveTab] = useState<ActiveTabState>('catalog');
    const [isFloatingCoachOpen, setIsFloatingCoachOpen] = useState<boolean>(false);

    // Theme Mode (Kunduz & Kechqurun)
    const [theme, setTheme] = useState<'dark' | 'light'>(() => {
        return (localStorage.getItem('fitmotion_theme') as 'dark' | 'light') || 'dark';
    });

    const toggleTheme = () => {
        const nextTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(nextTheme);
        localStorage.setItem('fitmotion_theme', nextTheme);
    };

    // PWA & Offline State
    const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
    const [showSyncSuccess, setShowSyncSuccess] = useState<boolean>(false);
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isInstalled, setIsInstalled] = useState<boolean>(false);

    useEffect(() => {
        const handleOnline = async () => {
            setIsOnline(true);
            setShowSyncSuccess(true);
            await syncOfflinePendingScores();
            loadLeaderboardData();
            setTimeout(() => setShowSyncSuccess(false), 5000);
        };

        const handleOffline = () => {
            setIsOnline(false);
        };

        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };

        const handleAppInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, []);

    const handleInstallPWA = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            setIsInstalled(true);
        }
        setDeferredPrompt(null);
    };

    const loadLeaderboardData = async () => {
        setIsRefreshing(true);
        try {
            const data = await getLeaderboard();
            setLeaderboard(data);
        } catch (e) {
            console.error('Failed to update leaderboard:', e);
        } finally {
            setIsRefreshing(false);
        }
    };

    useEffect(() => {
        // Initial load
        loadLeaderboardData();

        // Load existing player profile
        const storedProfile = getPlayerProfile();
        if (storedProfile) {
            setPlayer(storedProfile);
        } else {
            setIsModalOpen(true);
        }

        // Live sync polling every 5 seconds for real-time online updates
        const interval = setInterval(() => {
            loadLeaderboardData();
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    const handleSavePlayerName = async (name: string, avatar: string) => {
        const newProfile: PlayerProfile = player
            ? { ...player, name, avatar }
            : {
                  id: 'usr_' + Date.now(),
                  name,
                  avatar,
                  highScore: player?.highScore || 0,
                  totalJumps: player?.totalJumps || 0,
                  caloriesBurned: player?.caloriesBurned || 0,
                  playedGames: player?.playedGames || 0,
                  createdAt: Date.now(),
              };

        savePlayerProfile(newProfile);
        setPlayer(newProfile);
        setIsModalOpen(false);

        // Update leaderboard with player profile
        if (newProfile.highScore > 0) {
            const updated = await saveScoreToLeaderboard(newProfile, newProfile.highScore, newProfile.totalJumps, newProfile.caloriesBurned);
            setLeaderboard(updated);
        } else {
            loadLeaderboardData();
        }
    };

    const handleScoreFinished = async (score: number, jumps: number, calories: number) => {
        if (!player) return;

        const newHighScore = Math.max(player.highScore, score);
        const newTotalJumps = player.totalJumps + jumps;
        const newCalories = player.caloriesBurned + calories;

        const updatedProfile: PlayerProfile = {
            ...player,
            highScore: newHighScore,
            totalJumps: newTotalJumps,
            caloriesBurned: newCalories,
            playedGames: player.playedGames + 1,
        };

        savePlayerProfile(updatedProfile);
        setPlayer(updatedProfile);

        // Sync with global real-time backend leaderboard
        const updatedLeaderboard = await saveScoreToLeaderboard(updatedProfile, newHighScore, newTotalJumps, newCalories);
        setLeaderboard(updatedLeaderboard);
    };

    // Calculate current player's rank
    const currentPlayerRank = player
        ? leaderboard.findIndex(e => e.name.toLowerCase().trim() === player.name.toLowerCase().trim()) + 1
        : 0;

    // Estimate fat loss (1g fat approx 7.7 kcal)
    const totalCalories = player?.caloriesBurned || 0;
    const totalJumps = player?.totalJumps || 0;
    const estimatedFatLossGrams = (totalCalories / 7.7).toFixed(1);

    const handleSelectGame = (gameId: GameId) => {
        setPendingGameId(gameId);
        setIsWarmupOpen(true);
    };

    const handleCompleteWarmup = () => {
        if (pendingGameId) {
            setActiveTab(pendingGameId);
        }
        setIsWarmupOpen(false);
    };

    return (
        <div className={`min-h-screen font-sans flex flex-col justify-between p-3 md:p-6 pb-24 md:pb-6 relative overflow-x-hidden transition-colors duration-300 ${
            theme === 'light'
                ? 'bg-slate-100 text-slate-800 selection:bg-amber-400 selection:text-slate-950'
                : 'bg-[#080c15] text-slate-100 selection:bg-emerald-500 selection:text-slate-950'
        }`}>
            
            {/* AMBIENT BACKGROUND GLOW EFFECTS */}
            <div className={`fixed top-0 left-1/4 w-[500px] h-[500px] rounded-full blur-[120px] pointer-events-none -z-10 ${
                theme === 'light' ? 'bg-amber-400/15' : 'bg-emerald-500/10'
            }`}></div>
            <div className={`fixed bottom-0 right-1/4 w-[500px] h-[500px] rounded-full blur-[120px] pointer-events-none -z-10 ${
                theme === 'light' ? 'bg-sky-400/15' : 'bg-amber-500/10'
            }`}></div>

            {/* PLAYER NAME MODAL ON ENTRANCE */}
            <PlayerNameModal
                isOpen={isModalOpen}
                initialName={player?.name}
                onSaveName={handleSavePlayerName}
            />

            <div className="max-w-7xl mx-auto w-full flex flex-col gap-5">
                
                {/* OFFLINE / PWA NOTIFICATION BANNER */}
                {!isOnline && (
                    <div className="w-full bg-amber-950/90 border border-amber-500/50 rounded-xl p-3 px-4 flex items-center justify-between gap-3 text-xs text-amber-200 shadow-xl backdrop-blur-md animate-pulse">
                        <div className="flex items-center gap-2.5">
                            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="font-outfit font-semibold">
                                <strong className="text-amber-300">Oflayn rejim faol:</strong> Internet yo'q. Barcha ochkolaringiz va statistikangiz <code className="bg-amber-900/60 px-1.5 py-0.5 rounded text-amber-100">localStorage</code>da xavfsiz saqlanmoqda. Internet tiklanganda avtomatik serverga yuklanadi!
                            </span>
                        </div>
                        <span className="text-[10px] bg-amber-900 text-amber-300 font-mono px-2 py-0.5 rounded border border-amber-600/40 shrink-0">
                            PWA OFFLINE
                        </span>
                    </div>
                )}

                {showSyncSuccess && isOnline && (
                    <div className="w-full bg-emerald-950/90 border border-emerald-500/50 rounded-xl p-3 px-4 flex items-center justify-between gap-3 text-xs text-emerald-200 shadow-xl backdrop-blur-md">
                        <div className="flex items-center gap-2.5">
                            <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="font-outfit font-semibold">
                                <strong className="text-emerald-300">Internet aloqasi tiklandi!</strong> Mahalliy saqlangan oflayn natijalaringiz server bilan muvaffaqiyatli sinxronlandi.
                            </span>
                        </div>
                        <span className="text-[10px] bg-emerald-900 text-emerald-300 font-mono px-2 py-0.5 rounded border border-emerald-600/40 shrink-0">
                            PWA SYNC
                        </span>
                    </div>
                )}

                {/* EXHIBITION EVENT LIVE TICKER */}
                <div className={`w-full border rounded-xl px-4 py-2 flex flex-wrap items-center justify-between text-xs gap-2 backdrop-blur-md ${
                    theme === 'light'
                        ? 'bg-white/80 border-slate-200 text-slate-700 shadow-sm'
                        : 'bg-gradient-to-r from-emerald-950/80 via-slate-900 to-amber-950/80 border-emerald-500/30 text-slate-300'
                }`}>
                    <div className="flex items-center gap-2">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                        </span>
                        <span className={`font-outfit font-bold tracking-wider uppercase text-[11px] ${
                            theme === 'light' ? 'text-emerald-700' : 'text-emerald-400'
                        }`}>
                            TADBIR PREZENTATSIYA REJIMI • AI MOTION TRACKING ARENA
                        </span>
                    </div>

                    <div className="flex items-center gap-3 font-outfit text-[11px]">
                        {/* KUNDUZ / KECHQURUN MODE TOGGLE BUTTON */}
                        <button
                            onClick={toggleTheme}
                            className={`px-3 py-1 rounded-lg border font-outfit font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                                theme === 'light'
                                    ? 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200'
                                    : 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
                            }`}
                            title="Kunduzgi va kechqurungi rejimni almashtwristish"
                        >
                            {theme === 'light' ? (
                                <>
                                    <Sun className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                                    <span>☀️ KUNDUZGI REJIM</span>
                                </>
                            ) : (
                                <>
                                    <Moon className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                                    <span>🌙 KECHQURUNGI REJIM</span>
                                </>
                            )}
                        </button>

                        <button
                            onClick={() => setIsApkGuideOpen(true)}
                            className="bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-outfit font-black px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-md hover:scale-105 transition-all cursor-pointer"
                            title="APK yaratish va Google loginsiz foydalanish yo'riqnomasi"
                        >
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>📱 APK & LOGINSIZ ISHLATISH</span>
                        </button>

                        {deferredPrompt && (
                            <button
                                onClick={handleInstallPWA}
                                className="bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-outfit font-extrabold px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-md hover:scale-105 transition-all cursor-pointer"
                                title="FitMotion AI ilovasini telefon yoki kompyuterga o'rnatish"
                            >
                                <Download className="w-3.5 h-3.5" />
                                <span>PWA ILOVANI O'RNATISH</span>
                            </button>
                        )}
                        <span className="hidden sm:flex items-center gap-1 font-semibold text-amber-500">
                            ⚡ 33 Ta O'yin
                        </span>
                    </div>
                </div>

                {/* PLATFORM HEADER & BRANDING */}
                <header className={`border rounded-2xl p-3.5 md:p-5 flex flex-col md:flex-row items-center justify-between gap-4 backdrop-blur-xl transition-all ${
                    theme === 'light'
                        ? 'bg-white/95 border-slate-200 text-slate-900 shadow-lg'
                        : 'bg-slate-900/90 border-slate-800 text-white shadow-2xl'
                }`}>
                    <div className="flex items-center gap-3.5 w-full md:w-auto justify-between md:justify-start">
                        <div className="flex items-center gap-3">
                            <div 
                                onClick={() => setActiveTab('catalog')}
                                className="w-12 h-12 md:w-14 md:h-14 bg-gradient-to-br from-amber-400 via-amber-500 to-emerald-500 border border-amber-300/40 rounded-2xl flex items-center justify-center text-2xl md:text-3xl shadow-lg cursor-pointer hover:scale-105 transition-transform glow-amber"
                                title="O'yinlar Bo'limiga Qaytish"
                            >
                                ⚡
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h1 
                                        onClick={() => setActiveTab('catalog')}
                                        className={`font-outfit text-lg md:text-2xl font-black tracking-tight cursor-pointer transition-colors uppercase ${
                                            theme === 'light' ? 'text-slate-900 hover:text-amber-600' : 'text-white hover:text-amber-400'
                                        }`}
                                    >
                                        FITMOTION <span className="text-amber-500">AI</span>
                                    </h1>
                                    <span className="text-[10px] bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-outfit font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                                        Ozish Arena
                                    </span>
                                </div>
                                <p className={`text-[11px] md:text-xs font-sans mt-0.5 flex items-center gap-1.5 ${
                                    theme === 'light' ? 'text-slate-600' : 'text-slate-400'
                                }`}>
                                    <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                                    AI Kamera Bilan Ozish Hubi
                                </p>
                            </div>
                        </div>

                        {/* Mobile Day/Night Quick Switcher */}
                        <div className="flex md:hidden items-center gap-2">
                            <button
                                onClick={toggleTheme}
                                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                                    theme === 'light'
                                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                                        : 'bg-slate-800 text-amber-300 border-slate-700'
                                }`}
                                title="KUNDUZ / KECHQURUN"
                            >
                                {theme === 'light' ? <Sun className="w-4 h-4 text-amber-600" /> : <Moon className="w-4 h-4 text-amber-300" />}
                            </button>
                        </div>
                    </div>

                    {/* MAIN NAVIGATION SWITCHER BUTTONS (DESKTOP) */}
                    <div className="hidden md:flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
                        <button
                            onClick={() => setActiveTab('catalog')}
                            className={`px-4 py-2.5 rounded-xl border font-outfit font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                                activeTab === 'catalog'
                                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-300 shadow-md glow-amber'
                                    : theme === 'light'
                                        ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                        : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <Grid className="w-4 h-4" />
                            <span>🎮 O'YINLAR BO'LIMI</span>
                            <span className="text-[9px] bg-slate-950 text-amber-300 font-outfit font-black px-2 py-0.5 rounded-full ml-0.5">33</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('analytics')}
                            className={`px-4 py-2.5 rounded-xl border font-outfit font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                                activeTab === 'analytics'
                                    ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 border-cyan-300 shadow-md glow-cyan'
                                    : theme === 'light'
                                        ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                        : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <TrendingUp className="w-4 h-4" />
                            <span>📈 ANALITIKA & GRAFIK</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('achievements')}
                            className={`px-4 py-2.5 rounded-xl border font-outfit font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                                activeTab === 'achievements'
                                    ? 'bg-gradient-to-r from-purple-400 to-pink-500 text-slate-950 border-purple-300 shadow-md glow-purple'
                                    : theme === 'light'
                                        ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                        : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <Medal className="w-4 h-4" />
                            <span>🎖️ YUTUQLAR</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('presentation')}
                            className={`px-4 py-2.5 rounded-xl border font-outfit font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                                activeTab === 'presentation'
                                    ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 text-slate-950 border-amber-300 shadow-md glow-amber'
                                    : theme === 'light'
                                        ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                        : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <Presentation className="w-4 h-4 text-amber-500" />
                            <span>📊 PPTX</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('leaderboard')}
                            className={`px-4 py-2.5 rounded-xl border font-outfit font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                                activeTab === 'leaderboard'
                                    ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 border-emerald-300 shadow-md glow-emerald'
                                    : theme === 'light'
                                        ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                        : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <Trophy className="w-4 h-4" />
                            <span>🏆 REYTING</span>
                        </button>

                        <button
                            onClick={() => setIsCameraSettingsOpen(true)}
                            className={`px-3.5 py-2.5 border rounded-xl font-outfit font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer shadow-xs ${
                                theme === 'light'
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                                    : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-400/30 hover:border-amber-400'
                            }`}
                            title="Kamera va harakat sezgirligi sozlamalari"
                        >
                            <Sliders className="w-4 h-4 text-amber-500" />
                            <span>⚙️ KAMERA</span>
                        </button>

                        {/* CURRENT PLAYER BADGE & PROFILE */}
                        {player ? (
                            <div className={`flex items-center gap-2.5 border rounded-xl px-3 py-1.5 shadow-inner shrink-0 ${
                                theme === 'light' ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/80 border-slate-800'
                            }`}>
                                <span className="text-xl bg-amber-400/20 p-1 rounded-lg">{player.avatar}</span>
                                <div className="text-left">
                                    <div className="flex items-center gap-1.5">
                                        <span className={`font-bold text-xs font-outfit ${theme === 'light' ? 'text-slate-900' : 'text-slate-100'}`}>
                                            {player.name}
                                        </span>
                                        {currentPlayerRank > 0 && (
                                            <span className="text-[9px] bg-amber-400 text-slate-950 font-outfit font-extrabold px-1.5 py-0.2 rounded-md">
                                                #{currentPlayerRank}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-[10px] opacity-80 font-outfit">
                                        <strong className="text-amber-500 font-bold">{player.highScore} ball</strong> • <span className="text-rose-500 font-semibold">{totalCalories.toFixed(1)} kcal</span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => handleOpenShareModal()}
                                    className="p-1.5 text-amber-500 hover:text-amber-400 hover:bg-amber-500/10 rounded-lg transition-colors border border-amber-500/30 ml-1 cursor-pointer"
                                    title="Natijani Ulashish (Share Card)"
                                >
                                    <Share2 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                    onClick={() => setIsModalOpen(true)}
                                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors border border-slate-200 dark:border-slate-800 cursor-pointer"
                                    title="Ismni o'zgartirish"
                                >
                                    <Edit3 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setIsModalOpen(true)}
                                className="px-4 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 border border-amber-300 rounded-xl font-outfit text-xs font-black cursor-pointer shrink-0 shadow-md"
                            >
                                ISM KIRITISH
                            </button>
                        )}
                    </div>
                </header>

                {/* WEIGHT LOSS PROGRESS DASHBOARD BAR */}
                <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 text-white border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur-xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30 glow-purple">
                            <Flame className="w-5 h-5 animate-bounce" />
                        </div>
                        <div>
                            <div className="text-[10px] text-slate-400 font-outfit font-bold uppercase tracking-wider">
                                SIZNING OZISH VA ENERGIYA KO'RSATKICHINGIZ
                            </div>
                            <div className="text-sm md:text-base font-outfit font-extrabold text-white flex items-center gap-2.5 mt-0.5">
                                <span>{totalCalories.toFixed(1)} kcal yoqildi</span>
                                <span className="text-slate-600">•</span>
                                <span className="text-amber-400 font-outfit">~{estimatedFatLossGrams}g yog' eritildi</span>
                            </div>
                        </div>
                    </div>

                    <div className="w-full sm:w-auto flex items-center gap-3 bg-slate-900/90 px-4 py-2.5 rounded-xl border border-slate-800 justify-between">
                        <div>
                            <div className="text-[9px] text-slate-400 uppercase font-outfit font-bold tracking-wider">Kunlik Ozish Maqsadi</div>
                            <div className="text-xs font-outfit font-black text-emerald-400 mt-0.5">
                                {totalCalories >= 100 ? "🎯 MAQSAD BAJARILDI!" : `${Math.min(100, Math.floor(totalCalories))}/100 kcal`}
                            </div>
                        </div>
                        <div className="w-24 bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                            <div 
                                className="bg-gradient-to-r from-emerald-400 to-teal-400 h-full transition-all duration-300 shadow-sm"
                                style={{ width: `${Math.min(100, (totalCalories / 100) * 100)}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* ENERGY PLAYLIST - MOTIVATIONAL BACKGROUND AUDIO FOR HIGH INTENSITY WORKOUTS */}
                <EnergyPlaylist theme={theme} />

                {/* GAME SELECTION / QUICK ACCESS PILLS IF IN GAME MODE */}
                {activeTab !== 'catalog' && activeTab !== 'leaderboard' && (
                    <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-3 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3 backdrop-blur-xl">
                        <button
                            onClick={() => setActiveTab('catalog')}
                            className="w-full sm:w-auto py-2.5 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-outfit font-extrabold text-xs rounded-xl border border-amber-300 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md shrink-0"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>← O'YINLAR BO'LIMIGA QAYTISH</span>
                        </button>

                        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-thin">
                            {GAMES_LIST.map((game) => (
                                <button
                                    key={game.id}
                                    onClick={() => setActiveTab(game.id)}
                                    className={`py-2 px-3.5 rounded-xl border font-outfit font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                                        activeTab === game.id
                                            ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-md glow-emerald'
                                            : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                                    }`}
                                    title={game.title}
                                >
                                    <span>{game.icon}</span>
                                    <span className="hidden md:inline">{game.title}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* MAIN CONTENT AREA */}
                {activeTab === 'catalog' ? (
                    <div className="flex flex-col gap-8">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                            {/* 2 COLUMNS FOR GAMES HUB CATALOG */}
                            <section className="lg:col-span-2 w-full">
                                <GamesHub
                                    player={player}
                                    onSelectGame={handleSelectGame}
                                    theme={theme}
                                />
                            </section>

                            {/* 1 COLUMN FOR REAL-TIME LEADERBOARD SIDEBAR */}
                            <section className="lg:col-span-1 w-full">
                                <Leaderboard
                                    entries={leaderboard}
                                    currentPlayerName={player?.name}
                                    onRefresh={loadLeaderboardData}
                                    isRefreshing={isRefreshing}
                                    onOpenShareModal={handleOpenShareModal}
                                    theme={theme}
                                />
                            </section>
                        </div>

                        {/* REAL-TIME FITNESS COACH CHAT (GEMINI AI) */}
                        <FitnessCoachChat
                            player={player}
                            theme={theme}
                        />

                        {/* MASHQDAN KEYINGI TIKLANISH VA NAFAS ROXATI (AI RECOVERY & BREATHING) */}
                        <WorkoutRecoveryAssistant
                            player={player}
                            currentCalories={totalCalories}
                            currentJumps={totalJumps}
                            theme={theme}
                        />
                    </div>
                ) : activeTab === 'analytics' ? (
                    <div className="max-w-5xl mx-auto w-full flex flex-col gap-6">
                        {/* DAILY AI FITNESS TIPS PANEL */}
                        <DailyAIFitnessTip
                            player={player}
                            currentCalories={totalCalories}
                            currentJumps={totalJumps}
                            theme={theme}
                        />

                        {/* WEEKLY WORKOUT SUMMARY & MUSCLE HEATMAP DASHBOARD */}
                        <WeeklyWorkoutSummary
                            player={player}
                            currentCalories={totalCalories}
                            currentJumps={totalJumps}
                            theme={theme}
                            onSelectGame={handleSelectGame}
                        />

                        {/* WEEKLY CALORIE PROGRESS LINE CHART */}
                        <WeeklyCalorieChart
                            currentCalories={totalCalories}
                            dailyGoal={player?.dailyCalorieGoal || 100}
                            theme={theme}
                        />

                        {/* POST-WORKOUT RECOVERY & STRETCH ASSISTANT */}
                        <WorkoutRecoveryAssistant
                            player={player}
                            currentCalories={totalCalories}
                            currentJumps={totalJumps}
                            theme={theme}
                        />
                    </div>
                ) : activeTab === 'achievements' ? (
                    <div className="max-w-5xl mx-auto w-full flex flex-col gap-6">
                        <AchievementsBadge
                            player={player}
                            totalCalories={totalCalories}
                            totalJumps={totalJumps}
                            onOpenShareModal={handleOpenShareModal}
                            theme={theme}
                        />
                    </div>
                ) : activeTab === 'presentation' ? (
                    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6">
                        <PowerPointPresentation player={player} />
                    </div>
                ) : activeTab === 'leaderboard' ? (
                    <div className="max-w-3xl mx-auto w-full">
                        <Leaderboard
                            entries={leaderboard}
                            currentPlayerName={player?.name}
                            onRefresh={loadLeaderboardData}
                            isRefreshing={isRefreshing}
                            onOpenShareModal={handleOpenShareModal}
                            theme={theme}
                        />
                    </div>
                ) : (
                    <main className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                        {/* ACTIVE GAME ARENA (2 COLUMNS) */}
                        <section className="lg:col-span-2 w-full flex flex-col gap-3">
                            {/* ACTIVE GAME TOP CONTROL BAR WITH HOW TO PLAY BUTTON */}
                            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-xl backdrop-blur-xl">
                                <button
                                    onClick={() => setActiveTab('catalog')}
                                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-outfit font-bold flex items-center gap-2 transition-all border border-slate-700 cursor-pointer"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    <span>O'YINLAR KATALOGI</span>
                                </button>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            setPendingGameId(activeTab as GameId);
                                            setIsWarmupOpen(true);
                                        }}
                                        className="px-3.5 py-2 bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-white rounded-xl text-xs font-outfit font-black flex items-center gap-1.5 transition-all shadow-md cursor-pointer hover:scale-105 active:scale-95"
                                    >
                                        <Flame className="w-4 h-4 fill-white" />
                                        <span>🔥 60s ISINISH</span>
                                    </button>

                                    <button
                                        onClick={() => setIsVideoTutorialOpen(true)}
                                        className="px-4 py-2 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 rounded-xl text-xs font-outfit font-black flex items-center gap-2 transition-all shadow-lg glow-amber border border-amber-300 cursor-pointer hover:scale-105 active:scale-95"
                                    >
                                        <HelpCircle className="w-4 h-4 fill-slate-950 text-amber-300" />
                                        <span>❓ QANDAY O'YNALADI?</span>
                                    </button>
                                </div>
                            </div>

                            {activeTab === 'dino' ? (
                                <DinoGame
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'squat' ? (
                                <SquatRunner
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'flappy' ? (
                                <FlappyGlider
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'boxing' ? (
                                <PunchBoxer
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'slasher' ? (
                                <FruitSlasher
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'goalkeeper' ? (
                                <GoalKeeper
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'jack' ? (
                                <JumpingJackStar
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'plank' ? (
                                <PlankRunner
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'ski' ? (
                                <SkiSlalom
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'dunk' ? (
                                <BasketballDunk
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'rope' ? (
                                <JumpRope
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : activeTab === 'dodge' ? (
                                <LaserDodge
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            ) : (
                                <ArcadeExtraGame
                                    gameId={activeTab as GameId}
                                    player={player}
                                    onScoreFinished={handleScoreFinished}
                                />
                            )}
                        </section>

                        {/* LEADERBOARD SIDEBAR (1 COLUMN) */}
                        <section className="lg:col-span-1 w-full">
                            <Leaderboard
                                entries={leaderboard}
                                currentPlayerName={player?.name}
                                onRefresh={loadLeaderboardData}
                                isRefreshing={isRefreshing}
                                onOpenShareModal={handleOpenShareModal}
                            />
                        </section>
                    </main>
                )}

            </div>

            {/* FOOTER */}
            <footer className={`mt-8 text-center text-[11px] font-sans max-w-2xl mx-auto leading-relaxed p-4 rounded-2xl border backdrop-blur-xl shadow-lg flex items-center justify-center gap-2 ${
                theme === 'light'
                    ? 'bg-white/80 border-slate-200 text-slate-600'
                    : 'bg-slate-900/80 border-slate-800/80 text-slate-400'
            }`}>
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <p>💡 <strong className="text-amber-500">Ozish platformasi maslahati:</strong> Har kuni 10-15 daqiqa kamera qarshisida tana sakrashlari va harakatlari bilan 150-250 kcal yog' yoqing. Natijalaringiz avtomatik tarzda jonli reytingga qo'shiladi!</p>
            </footer>

            {/* FLOATING REAL-TIME AI FITNESS COACH OVERLAY FOR GAME SESSIONS */}
            <div className="fixed bottom-20 md:bottom-6 right-6 z-50 flex flex-col items-end gap-3 pointer-events-auto">
                {isFloatingCoachOpen ? (
                    <div className="w-[92vw] sm:w-96 shadow-2xl animate-fadeIn">
                        <FitnessCoachChat
                            player={player}
                            theme={theme}
                            isFloatingHUD={true}
                            onCloseHUD={() => setIsFloatingCoachOpen(false)}
                            gameContext={{
                                gameTitle: activeTab !== 'catalog' && activeTab !== 'analytics' && activeTab !== 'achievements' && activeTab !== 'presentation' && activeTab !== 'leaderboard'
                                    ? String(activeTab).toUpperCase() + " Game"
                                    : "FitMotion Arena",
                                calories: Math.floor(totalCalories),
                                jumps: totalJumps,
                                poseStatus: "Kamera Sezish Faol ✓"
                            }}
                        />
                    </div>
                ) : (
                    <button
                        onClick={() => setIsFloatingCoachOpen(true)}
                        className="bg-gradient-to-tr from-amber-500 via-rose-500 to-yellow-400 text-slate-950 px-4 py-3 rounded-2xl border-2 border-amber-300 shadow-2xl font-outfit font-black text-xs md:text-sm flex items-center gap-2.5 transition-all hover:scale-110 active:scale-95 cursor-pointer glow-amber group"
                    >
                        <span className="w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-950 animate-ping" />
                        <span className="text-base">🤖</span>
                        <span>COACH ALEX (AI)</span>
                        <span className="bg-slate-950 text-amber-400 text-[10px] px-2 py-0.5 rounded-full font-black border border-amber-400/40 uppercase tracking-widest">
                            REALTIME
                        </span>
                    </button>
                )}
            </div>

            {/* STICKY BOTTOM NAVIGATION BAR FOR MOBILE PHONES */}
            <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-50 border-t backdrop-blur-xl px-2 py-2 flex items-center justify-around shadow-2xl transition-all ${
                theme === 'light'
                    ? 'bg-white/95 border-slate-200 text-slate-800'
                    : 'bg-slate-950/95 border-slate-800 text-slate-200'
            }`}>
                <button
                    onClick={() => setActiveTab('catalog')}
                    className={`flex flex-col items-center gap-1 px-2.5 py-1 rounded-xl font-outfit font-bold text-[10px] transition-all cursor-pointer ${
                        activeTab === 'catalog'
                            ? 'text-amber-500 font-black scale-105'
                            : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <Grid className="w-5 h-5" />
                    <span>O'yinlar</span>
                </button>

                <button
                    onClick={() => setActiveTab('analytics')}
                    className={`flex flex-col items-center gap-1 px-2.5 py-1 rounded-xl font-outfit font-bold text-[10px] transition-all cursor-pointer ${
                        activeTab === 'analytics'
                            ? 'text-cyan-500 font-black scale-105'
                            : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <TrendingUp className="w-5 h-5" />
                    <span>Analitika</span>
                </button>

                <button
                    onClick={() => setActiveTab('achievements')}
                    className={`flex flex-col items-center gap-1 px-2.5 py-1 rounded-xl font-outfit font-bold text-[10px] transition-all cursor-pointer ${
                        activeTab === 'achievements'
                            ? 'text-purple-500 font-black scale-105'
                            : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <Medal className="w-5 h-5" />
                    <span>Yutuqlar</span>
                </button>

                <button
                    onClick={() => setActiveTab('presentation')}
                    className={`flex flex-col items-center gap-1 px-2.5 py-1 rounded-xl font-outfit font-bold text-[10px] transition-all cursor-pointer ${
                        activeTab === 'presentation'
                            ? 'text-amber-500 font-black scale-105'
                            : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <Presentation className="w-5 h-5" />
                    <span>PPTX</span>
                </button>

                <button
                    onClick={() => setActiveTab('leaderboard')}
                    className={`flex flex-col items-center gap-1 px-2.5 py-1 rounded-xl font-outfit font-bold text-[10px] transition-all cursor-pointer ${
                        activeTab === 'leaderboard'
                            ? 'text-emerald-500 font-black scale-105'
                            : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <Trophy className="w-5 h-5" />
                    <span>Reyting</span>
                </button>
            </nav>

            {/* FLOATING QUICK CAMERA SETTINGS BUTTON */}
            <button
                onClick={() => setIsCameraSettingsOpen(true)}
                className="fixed bottom-16 md:bottom-5 right-4 md:right-5 z-40 p-3 md:p-3.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 rounded-2xl shadow-2xl border-2 border-amber-200 flex items-center gap-2 cursor-pointer font-outfit font-black text-xs hover:scale-105 active:scale-95 transition-all glow-amber"
                title="Kamera burchagi va sezgirligini sozlash"
            >
                <Camera className="w-4 h-4 md:w-5 md:h-5 fill-slate-950" />
                <span className="hidden sm:inline uppercase tracking-wider">KAMERA SOZLAMALARI</span>
            </button>

            {/* POP-UP CAMERA SETTINGS MODAL */}
            <CameraSettingsModal
                isOpen={isCameraSettingsOpen}
                onClose={() => setIsCameraSettingsOpen(false)}
            />

            {/* POP-UP VIDEO TUTORIAL MODAL */}
            <VideoTutorialModal
                isOpen={isVideoTutorialOpen}
                onClose={() => setIsVideoTutorialOpen(false)}
                gameId={activeTab as GameId}
            />

            {/* PRE-GAME WARM-UP MODAL */}
            <WarmupModal
                isOpen={isWarmupOpen}
                onClose={() => setIsWarmupOpen(false)}
                onCompleteWarmup={handleCompleteWarmup}
                gameId={pendingGameId || (activeTab as GameId) || 'dino'}
            />

            {/* APK GUIDE MODAL */}
            <ApkGuideModal
                isOpen={isApkGuideOpen}
                onClose={() => setIsApkGuideOpen(false)}
            />

            {/* STYLIZED SHARE ACHIEVEMENT MODAL */}
            <ShareAchievementModal
                isOpen={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                player={player}
                totalCalories={totalCalories}
                totalJumps={totalJumps}
                initialAchievement={shareAchievementData}
            />
        </div>
    );
};

export default App;
