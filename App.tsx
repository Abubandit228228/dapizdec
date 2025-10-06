import React, { useState, useCallback, useEffect } from 'react';
import GameScreen from './components/GameScreen';
import DaySummaryScreen from './components/DaySummaryScreen';
import EndingScreen from './components/EndingScreen';
import { useGameLogic } from './hooks/useGameLogic';
import type { GamePhase, EndingType, Difficulty, SaveSlot } from './types';
import { SpeakerSlashIcon, SpeakerWaveIcon } from './components/icons';
import { playMenuMusic, stopMenuMusic, playInGameMusic, stopInGameMusic, setMuted, setMusicVolume, setSfxVolume } from './utils/audio';

const DifficultyButton: React.FC<{
  level: Difficulty;
  label: string;
  selected: Difficulty;
  onClick: (level: Difficulty) => void;
}> = ({ level, label, selected, onClick }) => (
  <button
    onClick={() => onClick(level)}
    className={`font-display text-xl md:text-2xl px-4 py-2 md:px-6 transition-colors border-2 ${
      selected === level
        ? 'bg-[#f3d994] text-black border-[#f3d994]'
        : 'bg-transparent text-[#f3d994] border-[#5a6477] hover:bg-[#414a5a] hover:border-[#f3d994]'
    }`}
  >
    {label}
  </button>
);


const MainMenu: React.FC<{ 
    onStart: (difficulty: Difficulty) => void;
    onLoad: () => void;
    onSettings: () => void;
    hasSave: boolean;
}> = ({ onStart, onLoad, onSettings, hasSave }) => {
    const [difficulty, setDifficulty] = useState<Difficulty>('normal');

    return (
      <div className="relative flex flex-col items-center justify-center h-screen bg-[#283141] text-[#f3d994] p-4 text-center">
        <h1 className="font-display text-6xl md:text-8xl mb-2 animate-pulse tracking-widest">ГРАНИЦА ПРАВДЫ</h1>
        <p className="text-lg md:text-xl text-slate-400 mb-10">Ваша совесть - последний рубеж.</p>
        
        <div className="mb-6 w-full max-w-sm md:max-w-2xl">
            <h2 className="text-2xl md:text-3xl text-center mb-4">СЛОЖНОСТЬ</h2>
            <div className="flex justify-center flex-wrap gap-2 md:space-x-4">
                <DifficultyButton level="easy" label="ЛЕГКО" selected={difficulty} onClick={setDifficulty} />
                <DifficultyButton level="normal" label="НОРМАЛЬНО" selected={difficulty} onClick={setDifficulty} />
                <DifficultyButton level="hard" label="СЛОЖНО" selected={difficulty} onClick={setDifficulty} />
                <DifficultyButton level="endless" label="БЕСКОНЕЧНЫЙ" selected={difficulty} onClick={setDifficulty} />
            </div>
        </div>

        <div className="flex flex-col space-y-4 items-center w-full max-w-sm md:max-w-md">
            {hasSave && (
                <button
                onClick={onLoad}
                className="w-full font-display text-3xl md:text-4xl bg-[#4a90e2] text-black px-8 py-3 md:px-12 md:py-4 border-2 border-black hover:bg-[#63a4f2] transition-colors shadow-lg"
                >
                ЗАГРУЗИТЬ СМЕНУ
                </button>
            )}
            <button
            onClick={() => onStart(difficulty)}
            className="w-full font-display text-3xl md:text-4xl bg-[#33b866] text-black px-8 py-3 md:px-12 md:py-4 border-2 border-black hover:bg-[#4ce27e] transition-colors shadow-lg"
            >
            {hasSave ? 'НОВАЯ СМЕНА' : 'ЗАСТУПИТЬ НА СМЕНУ'}
            </button>
             <button
            onClick={onSettings}
            className="w-full font-display text-2xl bg-[#414a5a] text-[#f3d994] px-6 py-2 border-2 border-black hover:bg-slate-600 transition-colors shadow-lg"
            >
            НАСТРОЙКИ
            </button>
        </div>
        <p className="absolute bottom-4 left-4 text-slate-500 text-lg">by FINNYLOSER</p>
      </div>
    );
}

const SettingsScreen: React.FC<{
    onBack: () => void;
    screenEffectsEnabled: boolean;
    setScreenEffectsEnabled: (enabled: boolean) => void;
    musicVolume: number;
    onMusicVolumeChange: (v: number) => void;
    sfxVolume: number;
    onSfxVolumeChange: (v: number) => void;
}> = ({ onBack, screenEffectsEnabled, setScreenEffectsEnabled, musicVolume, onMusicVolumeChange, sfxVolume, onSfxVolumeChange }) => {
    return (
        <div className="flex flex-col items-center justify-center h-screen bg-[#283141] text-[#f3d994] p-4 text-center">
            <h1 className="font-display text-6xl md:text-8xl mb-10 tracking-widest">НАСТРОЙКИ</h1>
            <div className="w-full max-w-md space-y-6 mb-8">
                 <label className="flex items-center justify-center gap-4 cursor-pointer text-2xl md:text-3xl text-slate-300 hover:text-white transition-colors">
                    <div className={`w-8 h-8 border-2 flex items-center justify-center transition-colors ${screenEffectsEnabled ? 'bg-[#f3d994] border-[#f3d994]' : 'border-slate-400'}`}>
                        {screenEffectsEnabled && <span className="text-black font-bold text-3xl leading-none select-none">✓</span>}
                    </div>
                    ЭФФЕКТЫ ЭКРАНА
                    <input 
                        type="checkbox" 
                        checked={screenEffectsEnabled}
                        onChange={(e) => setScreenEffectsEnabled(e.target.checked)}
                        className="hidden"
                    />
                </label>
                 <div className="text-xl">
                    <label htmlFor="musicVolume" className="block mb-2">ГРОМКОСТЬ МУЗЫКИ</label>
                    <input id="musicVolume" type="range" min="0" max="1" step="0.01" value={musicVolume} onChange={e => onMusicVolumeChange(parseFloat(e.target.value))}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#f3d994]" />
                </div>
                <div className="text-xl">
                    <label htmlFor="sfxVolume" className="block mb-2">ГРОМКОСТЬ ЭФФЕКТОВ</label>
                    <input id="sfxVolume" type="range" min="0" max="1" step="0.01" value={sfxVolume} onChange={e => onSfxVolumeChange(parseFloat(e.target.value))}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#f3d994]" />
                </div>
            </div>
            <button onClick={onBack} className="font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200">
                НАЗАД
            </button>
        </div>
    );
};

const LoadGameScreen: React.FC<{
    game: ReturnType<typeof useGameLogic>;
    onLoad: (slot: number) => void;
    onBack: () => void;
}> = ({ game, onLoad, onBack }) => {
    const [slots, setSlots] = useState<SaveSlot[]>([]);
    
    useEffect(() => {
        setSlots(game.getSaveSlots());
    }, [game]);

    const handleDelete = (slot: number) => {
        if (window.confirm(`Вы уверены, что хотите удалить сохранение в слоте ${slot}?`)) {
            game.deleteSave(slot);
            setSlots(game.getSaveSlots()); // Refresh slots
        }
    };

    const formatDateString = (iso: string) => {
        const d = new Date(iso);
        return `${d.toLocaleDateString('ru-RU')} ${d.toLocaleTimeString('ru-RU')}`;
    };

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-[#283141] text-[#f3d994] p-4 text-center">
            <h1 className="font-display text-6xl md:text-8xl mb-10 tracking-widest">ЗАГРУЗКА</h1>
            <div className="w-full max-w-2xl space-y-4 mb-8">
                {[1, 2, 3].map(slotNum => {
                    const slotData = slots.find(s => s.slot === slotNum);
                    if (slotData) {
                        return (
                            <div key={slotNum} className="bg-[#414a5a] border border-[#5a6477] p-4 flex flex-col md:flex-row justify-between items-center text-left gap-2">
                                <div className="flex-1">
                                    <p className="text-2xl text-white">СЛОТ {slotNum}</p>
                                    <p className="text-slate-300 text-sm">День: {slotData.day} | Деньги: ${slotData.money} | Сложность: {slotData.difficulty}</p>
                                    <p className="text-xs text-slate-400">Сохранено: {formatDateString(slotData.saveDate)}</p>
                                </div>
                                <div className="flex gap-2 w-full md:w-auto">
                                    <button onClick={() => onLoad(slotNum)} className="flex-1 md:flex-none bg-[#33b866] text-black px-4 py-2 hover:bg-[#4ce27e]">ЗАГРУЗИТЬ</button>
                                    <button onClick={() => handleDelete(slotNum)} className="flex-1 md:flex-none bg-[#b83333] text-black px-4 py-2 hover:bg-red-500">УДАЛИТЬ</button>
                                </div>
                            </div>
                        );
                    }
                    return (
                        <div key={slotNum} className="bg-[#343c4a] border border-dashed border-[#5a6477] p-4 flex justify-center items-center">
                            <p className="text-2xl text-slate-500">СЛОТ {slotNum} - ПУСТО</p>
                        </div>
                    );
                })}
            </div>
            <button onClick={onBack} className="font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200">
                НАЗАД
            </button>
        </div>
    );
};

const App: React.FC = () => {
  const [gamePhase, setGamePhase] = useState<GamePhase>('main_menu');
  const [isMuted, setIsMutedState] = useState(false);
  const [musicVolume, setMusicVolumeState] = useState(1);
  const [sfxVolume, setSfxVolumeState] = useState(1);
  const [hasSave, setHasSave] = useState(false);
  const [screenEffectsEnabled, setScreenEffectsEnabled] = useState(true);


  const game = useGameLogic();
  
  useEffect(() => {
    setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    setMusicVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    setSfxVolume(sfxVolume);
  }, [sfxVolume]);
  
  useEffect(() => {
    setHasSave(game.getSaveSlots().length > 0);
  }, [gamePhase, game]);

  useEffect(() => {
    if (['main_menu', 'load_game', 'settings_menu'].includes(gamePhase)) {
        stopInGameMusic();
        playMenuMusic();
    } else {
        stopMenuMusic();
    }
  }, [gamePhase]);


  useEffect(() => {
    document.body.classList.toggle('effects-enabled', screenEffectsEnabled);
  }, [screenEffectsEnabled]);

  const handleStartGame = (difficulty: Difficulty) => {
    game.resetGame(difficulty);
    setGamePhase('playing');
    playInGameMusic();
  };

  const handleLoadGameClick = () => {
    setGamePhase('load_game');
  };

  const handleLoadGame = (slot: number) => {
    if (game.loadGame(slot)) {
      setGamePhase('playing');
      playInGameMusic();
    }
  };

  const handleDayEnd = useCallback(() => {
    if (game.difficulty === 'endless') {
      setGamePhase('day_end');
      return;
    }

    if (game.gameState.day >= game.maxDay) {
       let ending: EndingType = 'SURVIVED';
        if (game.gameState.storyFlags.helpedResistance > 2) {
            ending = 'REVOLUTION_SUCCESS';
        } else if (game.gameState.money > 250 && game.gameState.storyFlags.helpedResistance === 0) {
            ending = 'REGIME_LOYALIST';
        }
       game.endGame(ending);
    } else {
      setGamePhase('day_end');
    }
  }, [game]);
  
  const handleExitToMenu = () => {
      setGamePhase('main_menu');
  };

  const handleNextDay = () => {
    game.startNextDay();
    setGamePhase('playing');
  };

  React.useEffect(() => {
    if (game.gameState.phase === 'game_over') {
      setGamePhase('game_over');
      stopInGameMusic();
    }
  }, [game.gameState.phase]);
  
  const renderScreen = () => {
    switch (gamePhase) {
      case 'main_menu':
        return <MainMenu onStart={handleStartGame} onLoad={handleLoadGameClick} onSettings={() => setGamePhase('settings_menu')} hasSave={hasSave} />;
      case 'settings_menu':
        return <SettingsScreen 
                    onBack={() => setGamePhase('main_menu')} 
                    screenEffectsEnabled={screenEffectsEnabled} 
                    setScreenEffectsEnabled={setScreenEffectsEnabled}
                    musicVolume={musicVolume}
                    onMusicVolumeChange={setMusicVolumeState}
                    sfxVolume={sfxVolume}
                    onSfxVolumeChange={setSfxVolumeState}
                />;
      case 'load_game':
        return <LoadGameScreen game={game} onLoad={handleLoadGame} onBack={() => setGamePhase('main_menu')} />;
      case 'playing':
        return <GameScreen 
            game={game} 
            onDayEnd={handleDayEnd} 
            onExitToMenu={handleExitToMenu}
            musicVolume={musicVolume}
            onMusicVolumeChange={setMusicVolumeState}
            sfxVolume={sfxVolume}
            onSfxVolumeChange={setSfxVolumeState}
            isMuted={isMuted}
            onMuteToggle={() => setIsMutedState(!isMuted)}
            screenEffectsEnabled={screenEffectsEnabled}
            setScreenEffectsEnabled={setScreenEffectsEnabled}
        />;
      case 'day_end':
        return <DaySummaryScreen game={game} onNextDay={handleNextDay} />;
      case 'game_over':
        return <EndingScreen ending={game.gameState.ending as EndingType} onRestart={() => {
            setGamePhase('main_menu');
            game.resetGame('normal');
        }} />;
      default:
        return <MainMenu onStart={handleStartGame} onLoad={handleLoadGameClick} onSettings={() => setGamePhase('settings_menu')} hasSave={hasSave}/>;
    }
  };

  return (
    <div className="relative min-h-screen">
      {renderScreen()}
    </div>
  );
};

export default App;