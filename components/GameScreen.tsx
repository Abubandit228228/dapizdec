import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { useGameLogic } from '../hooks/useGameLogic';
import type { Passport, EntryPermit, IDCard, Rule, WantedCriminal, MedicalPass, DocumentType, Traveler, Seal, Fingerprint, ContrabandItem, BaggageItem, SaveSlot, MoralEvent, MoralEventChoice } from '../types';
import { CheckIcon, CrossIcon, DocumentIcon, UserIcon, HandcuffsIcon, SpeakerSlashIcon, SpeakerWaveIcon } from './icons';
import { getInGameDate, formatDate, getFamilyStatusSummary, generateSeal as generateCorrectSeal, generateFingerprint as generateCorrectFingerprint } from '../utils/helpers';
import { playDocumentOpen, playSfxFound, playConveyor, stopConveyor, playScanning, playContrabandFound } from '../utils/audio';

type GameScreenProps = {
  game: ReturnType<typeof useGameLogic>;
  onDayEnd: () => void;
  onExitToMenu: () => void;
  musicVolume: number;
  onMusicVolumeChange: (volume: number) => void;
  sfxVolume: number;
  onSfxVolumeChange: (volume: number) => void;
  isMuted: boolean;
  onMuteToggle: () => void;
  screenEffectsEnabled: boolean;
  setScreenEffectsEnabled: (enabled: boolean) => void;
};

const Panel: React.FC<{ title: string, children: React.ReactNode, className?: string }> = ({ title, children, className }) => (
    <div className={`bg-[#414a5a] border border-[#5a6477] flex flex-col ${className}`}>
        <h2 className="font-display text-lg md:text-xl bg-[#343c4a] p-1 px-2 border-b border-[#5a6477] text-center tracking-widest">{title}</h2>
        <div className="p-2 flex-1 min-h-0 overflow-y-auto">{children}</div>
    </div>
);

// --- MODALS ---

const MoralEventModal: React.FC<{
    event: MoralEvent;
    onResolve: (choice: MoralEventChoice) => void;
    onClose: () => void;
}> = ({ event, onResolve, onClose }) => {
    const [resultNarrative, setResultNarrative] = useState<string | null>(null);

    const handleChoice = (choice: MoralEventChoice) => {
        onResolve(choice);
        setResultNarrative(choice.consequence.narrative || "Ваше решение принято.");
    };

    return (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4 font-display">
            <div className="bg-[#283141] border-2 border-[#f3d994] p-6 w-full max-w-2xl text-center">
                {!resultNarrative ? (
                    <>
                        <h2 className="text-3xl text-yellow-400 mb-4 tracking-wider">{event.title}</h2>
                        <p className="text-lg text-slate-300 mb-6 whitespace-pre-wrap">{event.description}</p>
                        <div className="flex flex-col space-y-3">
                            {event.choices.map((choice, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleChoice(choice)}
                                    className="w-full font-display text-xl bg-[#414a5a] text-[#f3d994] px-6 py-3 border border-[#5a6477] hover:bg-slate-600 hover:border-yellow-300 transition-colors"
                                >
                                    {choice.text}
                                </button>
                            ))}
                        </div>
                    </>
                ) : (
                    <>
                        <h2 className="text-3xl text-yellow-400 mb-4 tracking-wider">ПОСЛЕДСТВИЯ</h2>
                        <p className="text-lg text-slate-300 mb-6">{resultNarrative}</p>
                        <button
                            onClick={onClose}
                            className="w-1/2 font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200 transition-colors"
                        >
                            ПРОДОЛЖИТЬ
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};


const VerificationModal: React.FC<{
    title: string;
    imageA_url: string;
    imageB_url: string;
    discrepancyPoints: { x: number; y: number; r: number }[];
    onComplete: (found: boolean) => void;
    onDiscrepancyFound: () => void;
}> = ({ title, imageA_url, imageB_url, discrepancyPoints, onComplete, onDiscrepancyFound }) => {
    const [foundPoints, setFoundPoints] = useState<Set<string>>(new Set());
    const [showError, setShowError] = useState(false);
    const [noDiscrepanciesChecked, setNoDiscrepanciesChecked] = useState(false);

    const hasDiscrepancies = discrepancyPoints.length > 0;
    const allFound = foundPoints.size === discrepancyPoints.length;
    const canConfirm = noDiscrepanciesChecked || (hasDiscrepancies && allFound && foundPoints.size > 0) || (!hasDiscrepancies && noDiscrepanciesChecked);

    const handleImageClick = (e: React.MouseEvent<SVGSVGElement>) => {
        // If user thinks there are no discrepancies, don't let them click.
        if (noDiscrepanciesChecked) return;

        const svg = e.currentTarget;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const svgP = pt.matrixTransform(svg.getScreenCTM()?.inverse());

        for (const point of discrepancyPoints) {
            const dist = Math.sqrt(Math.pow(svgP.x - point.x, 2) + Math.pow(svgP.y - point.y, 2));
            const pointId = `${point.x}-${point.y}`;
            if (dist < point.r && !foundPoints.has(pointId)) {
                const newFound = new Set(foundPoints).add(pointId);
                setFoundPoints(newFound);
                setShowError(false); // Reset error on new find
                onDiscrepancyFound();
            }
        }
    };
    
    const handleToggleCheckbox = () => {
        setNoDiscrepanciesChecked(prev => !prev);
        setShowError(false); // Reset error when mode is changed
        setFoundPoints(new Set()); // Reset found points when toggling
    }

    const handleConfirm = () => {
        if (!canConfirm) {
            setShowError(true);
            return;
        };

        if (noDiscrepanciesChecked) {
            if (hasDiscrepancies) {
                // Player checked "no differences" but there are some.
                setShowError(true); 
            } else {
                // Player correctly identified no differences.
                onComplete(false);
            }
        } else { // Player is trying to confirm found differences.
            if (allFound) {
                // Player correctly found all differences.
                onComplete(true);
            } else {
                // Player missed some differences.
                setShowError(true);
            }
        }
    };


    return (
      <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4 font-display">
        <div className="bg-[#283141] border-2 border-[#f3d994] p-4 w-full max-w-4xl text-center">
            <h2 className="text-3xl text-[#f3d994] mb-4">{title}</h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                    <h3 className="text-xl text-slate-400">ДОКУМЕНТ</h3>
                    <div className="bg-slate-800 p-2 border-2 border-slate-600 relative">
                        <img src={imageA_url} alt="Document Version" className="w-full h-auto" />
                        <svg viewBox="0 0 100 100" className={`absolute inset-0 w-full h-full ${noDiscrepanciesChecked ? 'cursor-not-allowed' : 'cursor-crosshair'}`} onClick={handleImageClick}>
                          {Array.from(foundPoints).map(p => {
                              const [x, y] = p.split('-').map(Number);
                              const point = discrepancyPoints.find(dp => dp.x === x && dp.y === y);
                              return <circle key={p} cx={x} cy={y} r={point?.r || 5} stroke="red" strokeWidth="2" fill="none" />;
                          })}
                        </svg>
                    </div>
                </div>
                <div>
                    <h3 className="text-xl text-slate-400">ОБРАЗЕЦ</h3>
                    <img src={imageB_url} alt="Correct Version" className="w-full h-auto bg-slate-800 p-2 border-2 border-slate-600" />
                </div>
            </div>
            <div className="h-8 text-xl md:text-2xl mb-4 text-yellow-400">
                {showError && !canConfirm && <span className="text-red-500">ПРОВЕРКА НЕ ЗАВЕРШЕНА.</span>}
                {showError && canConfirm && !noDiscrepanciesChecked && hasDiscrepancies && `НАЙДЕНО: ${foundPoints.size} / ${discrepancyPoints.length}`}
                {showError && canConfirm && noDiscrepanciesChecked && hasDiscrepancies && <span className="text-red-500">ОБНАРУЖЕНЫ РАСХОЖДЕНИЯ.</span>}
            </div>
            <div className="flex flex-col md:flex-row justify-center items-center gap-4 md:gap-8">
                <label className="flex items-center justify-center gap-4 cursor-pointer text-xl md:text-2xl text-slate-400 hover:text-white transition-colors">
                    <div className={`w-8 h-8 border-2 flex items-center justify-center transition-colors ${noDiscrepanciesChecked ? 'bg-[#f3d994] border-[#f3d994]' : 'border-slate-400'}`}>
                        {noDiscrepanciesChecked && <span className="text-black font-bold text-3xl leading-none select-none">✓</span>}
                    </div>
                    НЕТ ОТЛИЧИЙ
                    <input 
                        type="checkbox" 
                        checked={noDiscrepanciesChecked}
                        onChange={handleToggleCheckbox}
                        className="hidden"
                    />
                </label>
                <button
                    onClick={handleConfirm}
                    disabled={!canConfirm}
                    className="w-full md:w-auto font-display text-xl md:text-2xl bg-[#f3d994] text-black px-6 py-3 md:px-8 hover:bg-yellow-200 transition-colors disabled:bg-slate-600 disabled:text-slate-400 disabled:cursor-not-allowed"
                >
                    ПОДТВЕРДИТЬ
                </button>
            </div>
        </div>
      </div>
    );
};

const BaggageScannerModal: React.FC<{
    baggage: BaggageItem[];
    contrabandList: ContrabandItem[];
    onComplete: (found: boolean) => void;
    onContrabandFound: () => void;
    onClose: () => void;
}> = ({ baggage, contrabandList, onComplete, onContrabandFound, onClose }) => {
    const [phase, setPhase] = useState<'start' | 'conveyor' | 'scan' | 'inspect'>('start');
    const [foundContraband, setFoundContraband] = useState<Set<string>>(new Set());
    const realContrabandCount = useMemo(() => baggage.filter(b => b.isContraband).length, [baggage]);

     useEffect(() => {
        if (phase === 'conveyor') {
            playConveyor();
            const timer = setTimeout(() => {
                stopConveyor();
                setPhase('scan');
            }, 2000); // 2s animation
            return () => {
                clearTimeout(timer);
                stopConveyor();
            };
        }
        if (phase === 'scan') {
            playScanning();
            const timer = setTimeout(() => setPhase('inspect'), 2500); // 2.5s scan
            return () => clearTimeout(timer);
        }
    }, [phase]);

    const toggleItem = (item: BaggageItem) => {
        if (!item.isContraband) return;
        const newSet = new Set(foundContraband);
        if (newSet.has(item.item.name)) {
            newSet.delete(item.item.name);
        }
        else {
            newSet.add(item.item.name);
            onContrabandFound();
        }
        setFoundContraband(newSet);
    }
    
    const renderScannerAnimation = () => (
      <div className="w-full max-w-4xl relative">
        <button onClick={onClose} className="absolute top-0 right-2 text-slate-400 hover:text-white z-20" aria-label="Close scanner">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
        <style>
            {`
            @keyframes move-belt {
                from { background-position: 0 0; }
                to { background-position: -100px 0; }
            }
            @keyframes scan-light {
                0% { top: -10%; opacity: 0; }
                10%, 90% { opacity: 1; }
                100% { top: 110%; opacity: 0; }
            }
            `}
        </style>
        <h2 className="text-3xl text-[#f3d994] mb-4 text-center">СКАНЕР БАГАЖА</h2>
        <div className="relative w-full h-80 bg-gray-700 border-2 border-slate-600 overflow-hidden">
            {/* Conveyor Belt */}
            <div className="absolute bottom-0 left-0 w-full h-16 bg-gray-800" style={{ backgroundImage: 'linear-gradient(45deg, #374151 25%, transparent 25%, transparent 75%, #374151 75%), linear-gradient(45deg, #374151 25%, transparent 25%, transparent 75%, #374151 75%)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 10px 10px', animation: phase === 'conveyor' ? 'move-belt 0.5s linear infinite' : 'none' }} />
            
            {/* Scanner Machine */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-full bg-gray-900 border-x-4 border-slate-500 flex flex-col items-center p-2 z-10 relative overflow-hidden">
                <div className="w-full h-8 bg-black border-2 border-slate-600 mb-2 flex items-center justify-around relative z-10">
                    <div className={`w-4 h-4 rounded-full ${phase === 'scan' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'}`}></div>
                    <div className="w-16 h-2 bg-slate-700"></div>
                </div>
                 {phase === 'scan' && (
                    <div className="absolute left-0 w-full h-1 bg-cyan-300 shadow-[0_0_15px_5px_rgba(0,255,255,0.7)] pointer-events-none" style={{ animation: 'scan-light 2.5s ease-in-out' }}></div>
                )}
            </div>

            {/* Baggage */}
            <div className={`absolute bottom-12 transition-all duration-[2000ms] ease-linear ${phase === 'start' ? 'left-8' : 'left-1/2 -translate-x-1/2'}`} style={{transformOrigin: 'bottom'}}>
                <button disabled={phase !== 'start'} onClick={() => setPhase('conveyor')} className="cursor-pointer disabled:cursor-default focus:outline-none">
                     <svg width="80" height="60" viewBox="0 0 80 60"><path d="M5 10 C5 5 10 5 10 5 H 70 C 70 5 75 5 75 10 V 50 C 75 55 70 55 70 55 H 10 C 10 55 5 55 5 50 Z" fill="#7a5230" /><path d="M30 0 H 50 C 52 0 52 5 50 5 H 30 C 28 5 28 0 30 0 Z" fill="#523a28"/></svg>
                </button>
            </div>
            
            {phase === 'start' && <p className="absolute top-4 left-1/2 -translate-x-1/2 text-white text-xl animate-pulse bg-black/50 p-2">НАЖМИТЕ НА БАГАЖ ДЛЯ СКАНИРОВАНИЯ</p>}
        </div>
     </div>
    );

    if (phase !== 'inspect') {
        return (
             <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4 font-display">
                {renderScannerAnimation()}
            </div>
        )
    }
    
    return (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4 font-display">
            <div className="bg-[#283141] border-2 border-[#f3d994] p-4 w-full max-w-4xl relative">
                <button onClick={onClose} className="absolute top-2 right-2 text-slate-400 hover:text-white z-10" aria-label="Close inspection">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                 </button>
                 <h2 className="text-3xl text-[#f3d994] mb-4 text-center">СОДЕРЖИМОЕ БАГАЖА</h2>
                 <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-1">
                        <h3 className="text-xl text-slate-400 border-b border-slate-600 mb-2">СПИСОК КОНТРАБАНДЫ</h3>
                        <div className="space-y-2">
                           {contrabandList.map(c => (
                               <div key={c.name} className="flex items-center gap-2 p-1 bg-red-900/50 border border-red-500">
                                   <img src={c.icon} alt={c.name} className="w-8 h-8 bg-black/20" />
                                   <span className="text-red-300">{c.name}</span>
                               </div>
                           ))}
                        </div>
                    </div>
                    <div className="col-span-2 bg-black/50 border-2 border-green-500/50 p-2 relative h-80">
                         <div className="absolute inset-0 bg-green-900/30"></div>
                          <div className="absolute inset-0" style={{background: 'repeating-linear-gradient(0deg, rgba(0,255,0,0.1) 0px, rgba(0,255,0,0.1) 1px, transparent 1px, transparent 4px)'}}></div>
                         <div className="grid grid-cols-3 gap-2 relative">
                            {baggage.map((b, i) => (
                                <button key={i} onClick={() => toggleItem(b)} className={`p-1 transition-all relative ${foundContraband.has(b.item.name) ? 'bg-yellow-400/50 ring-2 ring-yellow-300' : 'hover:bg-green-400/20'}`}>
                                    <img src={b.item.icon} alt={b.item.name} className="w-16 h-16 mx-auto" style={{filter: 'brightness(1.5) contrast(1.2)'}}/>
                                    {b.isContraband && <div className="absolute inset-0 bg-red-500/20 pointer-events-none"></div>}
                                </button>
                            ))}
                         </div>
                    </div>
                 </div>
                 <div className="text-center mt-4">
                     <p className="text-xl mb-4">ОТМЕЧЕНО ПРЕДМЕТОВ: {foundContraband.size} / {realContrabandCount}</p>
                     <button
                        onClick={() => onComplete(foundContraband.size === realContrabandCount && realContrabandCount > 0)}
                        className="w-1/2 font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200 transition-colors"
                     >
                        ЗАВЕРШИТЬ ОСМОТР
                     </button>
                 </div>
            </div>
        </div>
    );
};

const SaveGameModal: React.FC<{
    game: ReturnType<typeof useGameLogic>;
    onSave: (slot: number) => void;
    onClose: () => void;
}> = ({ game, onSave, onClose }) => {
    const [slots, setSlots] = useState<SaveSlot[]>([]);
    
    useEffect(() => {
        setSlots(game.getSaveSlots());
    }, [game]);

    const handleSaveClick = (slotNum: number) => {
        const existingSlot = slots.find(s => s.slot === slotNum);
        if (existingSlot) {
            if (window.confirm(`Вы уверены, что хотите перезаписать сохранение в слоте ${slotNum}?`)) {
                onSave(slotNum);
            }
        } else {
            onSave(slotNum);
        }
    };
    
    const formatDateString = (iso: string) => {
        const d = new Date(iso);
        return `${d.toLocaleDateString('ru-RU')} ${d.toLocaleTimeString('ru-RU')}`;
    };

    return (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4 font-display">
            <div className="bg-[#283141] border-2 border-[#f3d994] p-4 w-full max-w-2xl text-center">
                <h2 className="text-3xl text-[#f3d994] mb-4">СОХРАНИТЬ ИГРУ</h2>
                <div className="w-full space-y-4 mb-8">
                    {[1, 2, 3].map(slotNum => {
                        const slotData = slots.find(s => s.slot === slotNum);
                        return (
                             <button 
                                key={slotNum}
                                onClick={() => handleSaveClick(slotNum)}
                                className="w-full bg-[#414a5a] border border-[#5a6477] p-4 text-left hover:bg-slate-600 hover:border-yellow-400 transition-colors"
                            >
                                {slotData ? (
                                    <>
                                        <p className="text-2xl text-white">СЛОТ {slotNum}</p>
                                        <p className="text-slate-300 text-sm">День: {slotData.day} | Деньги: ${slotData.money} | Сложность: {slotData.difficulty}</p>
                                        <p className="text-xs text-slate-400">Сохранено: {formatDateString(slotData.saveDate)}</p>
                                    </>
                                ) : (
                                    <div className="flex justify-center items-center">
                                        <p className="text-2xl text-slate-500">СЛОТ {slotNum} - ПУСТО</p>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
                <button onClick={onClose} className="font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200">
                    ОТМЕНА
                </button>
            </div>
        </div>
    );
};

const GameMenu: React.FC<{
    onClose: () => void, 
    onExit: () => void, 
    onSaveClick: () => void,
    onSettingsClick: () => void,
    musicVolume: number, 
    onMusicVolumeChange: (v:number) => void,
    sfxVolume: number,
    onSfxVolumeChange: (v:number) => void,
    isMuted: boolean,
    onMuteToggle: () => void,
}> = ({onClose, onExit, onSaveClick, onSettingsClick, musicVolume, onMusicVolumeChange, sfxVolume, onSfxVolumeChange, isMuted, onMuteToggle}) => {
    return (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50 font-display">
            <div className="bg-[#283141] border-2 border-[#f3d994] p-8 shadow-lg w-full max-w-sm text-white">
                 <h2 className="text-4xl text-center mb-6 text-[#f3d994]">МЕНЮ</h2>
                 <div className="space-y-4 mb-6">
                    <div>
                        <label htmlFor="musicVolumeMenu" className="block mb-2 text-lg">МУЗЫКА</label>
                         <input 
                            id="musicVolumeMenu"
                            type="range" 
                            min="0" 
                            max="1" 
                            step="0.01" 
                            value={musicVolume} 
                            onChange={e => onMusicVolumeChange(parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#f3d994]"
                        />
                    </div>
                    <div>
                        <label htmlFor="sfxVolumeMenu" className="block mb-2 text-lg">ЭФФЕКТЫ</label>
                        <div className="flex items-center gap-4">
                            <input 
                                id="sfxVolumeMenu"
                                type="range" 
                                min="0" 
                                max="1" 
                                step="0.01" 
                                value={sfxVolume} 
                                onChange={e => onSfxVolumeChange(parseFloat(e.target.value))}
                                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#f3d994]"
                            />
                            <button onClick={onMuteToggle} className="text-slate-400 hover:text-white">
                                {isMuted ? <SpeakerSlashIcon /> : <SpeakerWaveIcon />}
                            </button>
                        </div>
                    </div>
                 </div>
                 <div className="flex flex-col space-y-4">
                    <button onClick={onClose} className="w-full font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200 transition-colors">
                        ПРОДОЛЖИТЬ
                    </button>
                    <button onClick={onSaveClick} className="w-full font-display text-2xl bg-[#4a90e2] text-black px-8 py-3 hover:bg-blue-400 transition-colors">
                        СОХРАНИТЬ
                    </button>
                    <button onClick={onSettingsClick} className="w-full font-display text-2xl bg-[#414a5a] text-[#f3d994] px-6 py-2 border-2 border-black hover:bg-slate-600 transition-colors">
                        НАСТРОЙКИ
                    </button>
                    <button onClick={onExit} className="w-full font-display text-2xl bg-[#b83333] text-black px-8 py-3 hover:bg-red-500 transition-colors">
                        ВЫХОД В ГЛАВНОЕ МЕНЮ
                    </button>
                 </div>
            </div>
        </div>
    )
}

const SettingsModal: React.FC<{
    onBack: () => void;
    screenEffectsEnabled: boolean;
    setScreenEffectsEnabled: (enabled: boolean) => void;
    musicVolume: number;
    onMusicVolumeChange: (v: number) => void;
    sfxVolume: number;
    onSfxVolumeChange: (v: number) => void;
}> = ({ onBack, screenEffectsEnabled, setScreenEffectsEnabled, musicVolume, onMusicVolumeChange, sfxVolume, onSfxVolumeChange }) => {
    return (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50 font-display">
            <div className="bg-[#283141] border-2 border-[#f3d994] p-8 shadow-lg w-full max-w-sm text-white">
                <h2 className="text-4xl text-center mb-6 text-[#f3d994]">НАСТРОЙКИ</h2>
                <div className="w-full space-y-6 mb-8">
                     <label className="flex items-center justify-center gap-4 cursor-pointer text-xl text-slate-300 hover:text-white transition-colors">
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
                    <div className="text-lg">
                        <label htmlFor="musicVolumeModal" className="block mb-2">ГРОМКОСТЬ МУЗЫКИ</label>
                        <input id="musicVolumeModal" type="range" min="0" max="1" step="0.01" value={musicVolume} onChange={e => onMusicVolumeChange(parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#f3d994]" />
                    </div>
                    <div className="text-lg">
                        <label htmlFor="sfxVolumeModal" className="block mb-2">ГРОМКОСТЬ ЭФФЕКТОВ</label>
                        <input id="sfxVolumeModal" type="range" min="0" max="1" step="0.01" value={sfxVolume} onChange={e => onSfxVolumeChange(parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#f3d994]" />
                    </div>
                </div>
                <button onClick={onBack} className="w-full font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200">
                    НАЗАД
                </button>
            </div>
        </div>
    );
};

const DocumentViewer: React.FC<{ traveler: Traveler | null, activeDocType: DocumentType | null, today: Date }> = ({ traveler, activeDocType, today }) => {
    
    let doc: Passport | EntryPermit | IDCard | MedicalPass | undefined | null = null;
    const type = activeDocType;

    if (traveler && type) {
        switch (type) {
            case 'passport': doc = traveler.documents.passport; break;
            case 'entryPermit': doc = traveler.documents.entryPermit; break;
            case 'idCard': doc = traveler.documents.idCard; break;
            case 'medicalPass': doc = traveler.documents.medicalPass; break;
        }
    }

    const validity = useMemo(() => {
        if (!traveler || !type || !doc) return { isValid: true, reason: '' };
        
        const { passport } = traveler.documents;
        
        switch (type) {
            case 'passport': {
                const p = doc as Passport;
                if (new Date(p.expiryDate) < today) {
                    return { isValid: false, reason: 'Срок действия истёк.' };
                }
                return { isValid: true, reason: 'Действителен.' };
            }
            case 'idCard': {
                const id = doc as IDCard;
                if (!passport) return { isValid: true, reason: 'Нет паспорта для сверки.' };
                if (id.name !== passport.name) return { isValid: false, reason: 'Несовпадение имени.' };
                if (id.dob !== passport.dob) return { isValid: false, reason: 'Несовпадение даты рожд.' };
                if (id.nationality !== passport.nationality) return { isValid: false, reason: 'Несовпадение гражданства.' };
                return { isValid: true, reason: 'Данные совпадают.' };
            }
            case 'entryPermit': {
                const p = doc as EntryPermit;
                if (!passport) return { isValid: true, reason: 'Нет паспорта для сверки.' };
                if (p.name !== passport.name) return { isValid: false, reason: 'Несовпадение имени.' };
                if (p.passportId !== passport.id) return { isValid: false, reason: 'Несовпадение номера паспорта.' };
                if (p.entryDate !== formatDate(today)) return { isValid: false, reason: 'Неверная дата въезда.' };
                return { isValid: true, reason: 'Данные совпадают.' };
            }
            case 'medicalPass': {
                const m = doc as MedicalPass;
                if (m.vaccinationStatus === 'EXPIRED') return { isValid: false, reason: 'Вакцинация просрочена.' };
                if (!passport) return { isValid: true, reason: 'Нет паспорта для сверки.' };
                if (m.name !== passport.name) return { isValid: false, reason: 'Несовпадение имени.' };
                if (m.dob !== passport.dob) return { isValid: false, reason: 'Несовпадение даты рожд.' };
                return { isValid: true, reason: 'Данные совпадают.' };
            }
            default:
                return { isValid: true, reason: '' };
        }
    }, [traveler, type, doc, today]);


    if (!doc || !type) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4 text-center">
                <DocumentIcon />
                <p className="mt-2 text-lg">Выберите документ для проверки.</p>
            </div>
        );
    }
    
    const getDocTitle = (t: DocumentType) => {
        switch(t) {
            case 'passport': return "ПАСПОРТ";
            case 'entryPermit': return "РАЗРЕШЕНИЕ НА ВЪЕЗД";
            case 'idCard': return "УД. ЛИЧНОСТИ";
            case 'medicalPass': return "МЕДИЦИНСКИЙ ПРОПУСК";
            default: return "ДОКУМЕНТ";
        }
    }

    const renderContent = () => {
        switch(type) {
            case 'passport':
                const passport = doc as Passport;
                return (
                    <div className="grid grid-cols-3 gap-2">
                         <div className="col-span-1 space-y-1">
                            <img src={passport.photoUrl} alt="Passport Photo" className="w-20 h-24 border-2 border-slate-500 object-cover bg-slate-700 mb-1"/>
                            {passport.seal && <img src={passport.seal.url} alt="Seal" className="w-20 h-20" />}
                         </div>
                        <div className="col-span-2 space-y-1">
                            <p>НОМЕР: {passport.id}</p>
                            <p>ИМЯ: {passport.name}</p>
                            <p>ДАТА РОЖД.: {passport.dob}</p>
                            <p>ГРАЖДАНСТВО: {passport.nationality}</p>
                            <p>ГОРОД ВЫДАЧИ: {passport.cityOfIssuance}</p>
                            <p>ВЫДАН: {passport.issueDate}</p>
                            <p>ИСТЕКАЕТ: {passport.expiryDate}</p>
                            {passport.fingerprint && <img src={passport.fingerprint.url} alt="Fingerprint" className="w-16 h-16 mt-2 border border-slate-500" />}
                        </div>
                    </div>
                );
            case 'entryPermit':
                const permit = doc as EntryPermit;
                return (
                    <div className="flex justify-between">
                      <div className="space-y-1">
                          <p>ИМЯ: {permit.name}</p>
                          <p>НОМЕР ПАСПОРТА: {permit.passportId}</p>
                          <p>ЦЕЛЬ: {permit.purpose}</p>
                          <p>СРОК: {permit.duration} дней</p>
                          <p>ДАТА ВЪЕЗДА: {permit.entryDate}</p>
                      </div>
                       {permit.seal && <img src={permit.seal.url} alt="Seal" className="w-24 h-24" />}
                    </div>
                );
            case 'idCard':
                const idCard = doc as IDCard;
                return (
                     <div className="flex justify-between">
                        <div className="space-y-1">
                            <p>ИМЯ: {idCard.name}</p>
                            <p>НОМЕР: {idCard.id}</p>
                            <p>ДАТА РОЖД.: {idCard.dob}</p>
                            <p>АДРЕС: {idCard.address}</p>
                            <p>ГРАЖДАНСТВО: {idCard.nationality}</p>
                        </div>
                        {idCard.fingerprint && <img src={idCard.fingerprint.url} alt="Fingerprint" className="w-24 h-24 border border-slate-500" />}
                    </div>
                );
            case 'medicalPass':
                const medicalPass = doc as MedicalPass;
                return (
                    <div className="space-y-1">
                        <p>ИМЯ: {medicalPass.name}</p>
                        <p>НОМЕР: {medicalPass.id}</p>
                        <p>ДАТА РОЖД.: {medicalPass.dob}</p>
                        <p>ВЫДАН: {medicalPass.issueDate}</p>
                        <p>ВАКЦИНАЦИЯ: <span className={medicalPass.vaccinationStatus === 'VALID' ? 'text-green-400' : 'text-red-500'}>{medicalPass.vaccinationStatus}</span></p>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="bg-slate-800/50 p-3 text-sm text-white w-full h-full flex flex-col">
            <h3 className="text-lg text-[#f3d994] border-b border-slate-600 mb-2">{getDocTitle(type)}</h3>
            <div className="flex-1 overflow-y-auto">
                {renderContent()}
            </div>
             {validity.reason && (
                 <div className="mt-2 pt-2 border-t border-slate-600">
                    <p className="font-bold">СТАТУС ПРОВЕРКИ:</p>
                    <p className={`text-lg font-bold ${validity.isValid ? 'text-green-400' : 'text-red-500'}`}>
                        {validity.reason}
                    </p>
                </div>
            )}
        </div>
    );
};

const DirectivesPanelContent: React.FC<{ rules: Rule[], narrative: string, contraband: ContrabandItem[] }> = ({ rules, narrative, contraband }) => (
    <>
        {narrative && (
            <div className="p-2 border-b border-[#5a6477] bg-black/20 text-yellow-200 text-sm">
                <h3 className="font-bold text-center mb-1">СВОДКА ДНЯ</h3>
                <p className="text-center italic">"{narrative}"</p>
            </div>
        )}
        <ul className="space-y-2 text-sm text-slate-300 p-2">
            {rules.map((rule) => (
                <li key={rule.id}>- {rule.text}</li>
            ))}
        </ul>
        {contraband.length > 0 && (
            <div className="p-2 border-t border-[#5a6477]">
                <h3 className="font-bold text-center mb-1 text-red-400">КОНТРАБАНДА</h3>
                <ul className="space-y-1 text-sm text-red-300">
                    {contraband.map(c => <li key={c.name}>- {c.name}</li>)}
                </ul>
            </div>
        )}
    </>
);


const WantedListPanel: React.FC<{ wanted: WantedCriminal[] }> = ({ wanted }) => (
    <Panel title="РОЗЫСК" className="h-1/2">
        {wanted.length === 0 ? (
            <p className="text-slate-400 text-center pt-4">Сегодня нет разыскиваемых лиц.</p>
        ) : (
            <div className="space-y-2">
                {wanted.map(criminal => (
                    <div key={criminal.name} className="flex items-center gap-2 bg-black/20 p-1">
                        <img src={criminal.photoUrl} alt={criminal.name} className="w-12 h-14 border border-red-500 object-cover" />
                        <div>
                            <p className="text-red-400 font-bold">{criminal.name}</p>
                            <p className="text-sm text-slate-300">Причина: {criminal.reason}</p>
                        </div>
                    </div>
                ))}
            </div>
        )}
    </Panel>
);

const MobileBriefingPanel: React.FC<{game: GameScreenProps['game'], onClose: () => void}> = ({game, onClose}) => (
    <div className="absolute inset-0 bg-black/80 z-40 p-4 flex flex-col gap-4 md:hidden">
        <div className="bg-[#283141] border-2 border-[#f3d994] flex-1 flex flex-col min-h-0">
            <Panel title="DAILY DIRECTIVES" className="h-1/2">
                <DirectivesPanelContent rules={game.gameState.dailyRules} narrative={game.gameState.dailyNarrative} contraband={game.gameState.dailyContraband}/>
            </Panel>
            <WantedListPanel wanted={game.gameState.wantedList} />
        </div>
        <button onClick={onClose} className="w-full font-display text-2xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200 transition-colors">
            ЗАКРЫТЬ
        </button>
    </div>
)


const GameScreen: React.FC<GameScreenProps> = ({ game, onDayEnd, onExitToMenu, musicVolume, onMusicVolumeChange, sfxVolume, onSfxVolumeChange, isMuted, onMuteToggle, screenEffectsEnabled, setScreenEffectsEnabled }) => {
  const { gameState, currentTraveler, resolveMoralEvent, dismissMoralEvent } = game;
  const [activeDoc, setActiveDoc] = useState<DocumentType | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const [activeModal, setActiveModal] = useState<'seal' | 'fingerprint' | 'baggage' | null>(null);
  const [inspectionTarget, setInspectionTarget] = useState<{docType: DocumentType, doc: any} | null>(null);
  const [inspectionResults, setInspectionResults] = useState({
      seal: false,
      fingerprint: false,
      baggage: false,
  });

  const inGameDate = getInGameDate(gameState.day);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!currentTraveler && gameState.travelersToday.length > 0 && gameState.currentTravelerIndex >= gameState.travelersToday.length) {
      onDayEnd();
    }
  }, [currentTraveler, onDayEnd, gameState.travelersToday.length, gameState.currentTravelerIndex]);

  useEffect(() => {
      setActiveDoc(null);
      setInspectionResults({ seal: false, fingerprint: false, baggage: false });
  }, [currentTraveler]);
  
  const handleProcessTraveler = (decision: 'approve' | 'deny' | 'detain') => {
      if (isMenuOpen || showBriefing || activeModal || isSaveModalOpen || gameState.activeMoralEvent) return;
      game.processTraveler(decision);
  }
  
  const handleDocSelect = (docType: DocumentType) => {
    playDocumentOpen();
    setActiveDoc(docType);
  };
  
  const handleInspection = (type: 'seal' | 'fingerprint' | 'baggage') => {
      if (type === 'seal' || type === 'fingerprint') {
          const doc = currentTraveler?.documents[activeDoc as keyof typeof currentTraveler.documents];
          if(doc) setInspectionTarget({ docType: activeDoc!, doc: doc });
      }
      setActiveModal(type);
  };
  
  const handleSaveGame = (slot: number) => {
      game.saveGame(slot);
      setIsSaveModalOpen(false);
  };

  if (!currentTraveler && !gameState.activeMoralEvent) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#283141] text-[#f3d994] font-display text-2xl">
        {gameState.day > 0 ? 'Закрытие поста на сегодня...' : 'Загрузка смены...'}
      </div>
    );
  }
  
  const renderModal = () => {
      if (!activeModal || !currentTraveler) return null;
      switch(activeModal) {
          case 'seal':
              if(!inspectionTarget?.doc.seal) return null;
              const seal = inspectionTarget.doc.seal as Seal;
              return <VerificationModal 
                        title="ПРОВЕРКА ПЕЧАТИ"
                        imageA_url={seal.url}
                        imageB_url={generateCorrectSeal(currentTraveler.id + inspectionTarget.docType, false).url}
                        discrepancyPoints={seal.discrepancyPoints || []}
                        onComplete={(found) => {
                            if(found) setInspectionResults(prev => ({...prev, seal: true}));
                            setActiveModal(null);
                        }}
                        onDiscrepancyFound={playSfxFound}
                       />
          case 'fingerprint':
              if(!inspectionTarget?.doc.fingerprint) return null;
              const fp = inspectionTarget.doc.fingerprint as Fingerprint;
              return <VerificationModal 
                        title="СВЕРКА ОТПЕЧАТКОВ"
                        imageA_url={fp.url}
                        imageB_url={generateCorrectFingerprint(currentTraveler.id, false).url}
                        discrepancyPoints={fp.discrepancyPoints || []}
                        onComplete={(found) => {
                             if(found) setInspectionResults(prev => ({...prev, fingerprint: true}));
                            setActiveModal(null);
                        }}
                        onDiscrepancyFound={playSfxFound}
                       />
          case 'baggage':
             return <BaggageScannerModal 
                        baggage={currentTraveler.baggageContents || []}
                        contrabandList={gameState.dailyContraband}
                        onComplete={(found) => {
                            if(found) setInspectionResults(prev => ({...prev, baggage: true}));
                            setActiveModal(null);
                        }}
                        onContrabandFound={playContrabandFound}
                        onClose={() => setActiveModal(null)}
                      />
          default: return null;
      }
  }

  const formattedInGameDate = `${inGameDate.getFullYear()}.${String(inGameDate.getMonth() + 1).padStart(2, '0')}.${String(inGameDate.getDate()).padStart(2, '0')}`;
  const formattedRealTime = currentTime.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const familyStatus = getFamilyStatusSummary(gameState.familyStatus);

  const travelerDocs = currentTraveler?.documents;
  const peopleInQueue = currentTraveler ? gameState.travelersToday.length - gameState.currentTravelerIndex -1 : gameState.travelersToday.length - gameState.currentTravelerIndex;
  
  return (
    <div className="relative flex flex-col h-screen bg-[#283141] text-[#f3d994] overflow-hidden">
      {isMenuOpen && <GameMenu 
        onClose={() => setIsMenuOpen(false)} 
        onExit={onExitToMenu} 
        onSaveClick={() => {
            setIsMenuOpen(false);
            setIsSaveModalOpen(true);
        }}
        onSettingsClick={() => {
            setIsMenuOpen(false);
            setIsSettingsOpen(true);
        }}
        musicVolume={musicVolume} 
        onMusicVolumeChange={onMusicVolumeChange}
        sfxVolume={sfxVolume}
        onSfxVolumeChange={onSfxVolumeChange}
        isMuted={isMuted}
        onMuteToggle={onMuteToggle}
      />}
      {isSettingsOpen && <SettingsModal 
        onBack={() => {
            setIsSettingsOpen(false);
            setIsMenuOpen(true);
        }}
        screenEffectsEnabled={screenEffectsEnabled}
        setScreenEffectsEnabled={setScreenEffectsEnabled}
        musicVolume={musicVolume}
        onMusicVolumeChange={onMusicVolumeChange}
        sfxVolume={sfxVolume}
        onSfxVolumeChange={onSfxVolumeChange}
       />}
      {isSaveModalOpen && <SaveGameModal game={game} onSave={handleSaveGame} onClose={() => setIsSaveModalOpen(false)} />}
      {showBriefing && <MobileBriefingPanel game={game} onClose={() => setShowBriefing(false)} />}
      {gameState.activeMoralEvent && (
          <MoralEventModal 
              event={gameState.activeMoralEvent}
              onResolve={resolveMoralEvent}
              onClose={dismissMoralEvent}
          />
      )}
      {renderModal()}
      
      {/* Header */}
      <header className="bg-black/30 p-2 text-center border-b-2 border-yellow-600/50 flex justify-between items-center px-2 md:px-4">
        <div className="flex items-center space-x-2 md:space-x-4">
            <button onClick={() => setIsMenuOpen(true)} className="font-display text-lg md:text-xl bg-[#414a5a] text-[#f3d994] px-3 py-1 border border-[#5a6477] hover:bg-slate-600 hover:border-[#f3d994] transition-colors">МЕНЮ</button>
            <div className="text-sm md:text-lg text-slate-400 hidden sm:block">
                <p><span className="hidden md:inline">ДАТА: </span><span className="text-white">{formattedInGameDate}</span></p>
                <p><span className="hidden md:inline">ВРЕМЯ: </span><span className="text-white">{formattedRealTime}</span></p>
            </div>
             <button onClick={() => setShowBriefing(true)} className="font-display text-lg bg-[#414a5a] text-[#f3d994] px-3 py-1 border border-[#5a6477] hover:bg-slate-600 hover:border-[#f3d994] transition-colors md:hidden">СВОДКА</button>
        </div>
        <h1 className="text-2xl md:text-4xl tracking-widest" style={{textShadow: "0 0 5px #f3d994, 0 0 10px #f3d994"}}>ORDER CHECKPOINT</h1>
        <div className="flex items-center space-x-2 md:space-x-6 text-sm md:text-xl">
            <p><span className="hidden md:inline">ДЕНЬ: </span><span className="text-white">{gameState.day}</span></p>
            <p><span className="text-green-400">${gameState.money}</span></p>
            <p><span className="hidden md:inline">ОШИБКИ: </span><span className="text-red-500">{gameState.mistakes}/3</span></p>
            <p className="hidden sm:block">СЕМЬЯ: <span className={familyStatus.color}>{familyStatus.text}</span></p>
        </div>
      </header>
      
       {currentTraveler && (
         <>
            {/* Desktop Layout */}
            <main className="flex-1 hidden md:grid md:grid-cols-12 gap-4 p-4 min-h-0">
                <aside className="col-span-3 flex flex-col gap-4">
                    <Panel title="DAILY DIRECTIVES" className="h-1/2">
                        <DirectivesPanelContent rules={gameState.dailyRules} narrative={gameState.dailyNarrative} contraband={gameState.dailyContraband} />
                    </Panel>
                    <WantedListPanel wanted={gameState.wantedList} />
                </aside>

                <section className="col-span-5 flex flex-col gap-4">
                    <Panel title="INSPECTION DESK" className="h-1/2 items-center justify-center text-center">
                        <img src={currentTraveler.documents.passport?.photoUrl} alt="Traveler" className="h-32 w-32 border-4 border-black object-cover bg-slate-800" />
                        <p className="text-lg text-white mt-4 italic">"{currentTraveler.dialogue}"</p>
                    </Panel>
                    <div className="bg-[#414a5a] border border-[#5a6477] flex-1">
                        <DocumentViewer traveler={currentTraveler} activeDocType={activeDoc} today={inGameDate} />
                    </div>
                </section>

                <aside className="col-span-4 flex flex-col gap-4">
                <Panel title="TRAVELER QUEUE" className="h-1/4">
                    <div className="flex items-center justify-center h-full gap-2">
                        {peopleInQueue > 0 ? (
                        Array.from({ length: Math.min(peopleInQueue, 5) }).map((_, i) => (
                            <UserIcon key={i} className={`h-16 w-16 ${i > 2 ? 'opacity-50' : ''}`} />
                        ))
                        ) : <p className="text-slate-400">Очередь пуста.</p>}
                    </div>
                </Panel>
                <Panel title="TRAVELER DOSSIER" className="flex-auto">
                        <div className="text-lg mb-4">ИМЯ: <span className="text-white">{currentTraveler.name}</span></div>
                        <h3 className="text-lg border-b border-[#5a6477] mb-2">ДОКУМЕНТЫ</h3>
                        <div className="space-y-2">
                            {travelerDocs.passport && <button onClick={() => handleDocSelect('passport')} className={`w-full text-left p-2 transition-colors ${activeDoc === 'passport' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Паспорт</button>}
                            {travelerDocs.entryPermit && <button onClick={() => handleDocSelect('entryPermit')} className={`w-full text-left p-2 transition-colors ${activeDoc === 'entryPermit' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Разрешение на въезд</button>}
                            {travelerDocs.idCard && <button onClick={() => handleDocSelect('idCard')} className={`w-full text-left p-2 transition-colors ${activeDoc === 'idCard' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Уд. личности</button>}
                            {travelerDocs.medicalPass && <button onClick={() => handleDocSelect('medicalPass')} className={`w-full text-left p-2 transition-colors ${activeDoc === 'medicalPass' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Мед. пропуск</button>}
                        </div>
                </Panel>
                    <Panel title="INSPECTION TOOLS" className="flex-shrink-0">
                        <div className="grid grid-cols-1 gap-2">
                            <button onClick={() => handleInspection('seal')} disabled={!activeDoc || !travelerDocs || !(travelerDocs[activeDoc as keyof typeof travelerDocs] as any)?.seal} className="w-full text-left p-2 bg-[#343c4a] hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed">Проверить печать</button>
                            <button onClick={() => handleInspection('fingerprint')} disabled={!activeDoc || !travelerDocs || !(travelerDocs[activeDoc as keyof typeof travelerDocs] as any)?.fingerprint} className="w-full text-left p-2 bg-[#343c4a] hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed">Сверить отпечатки</button>
                            <button onClick={() => handleInspection('baggage')} disabled={!currentTraveler.hasBaggage} className="w-full text-left p-2 bg-[#343c4a] hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed">Осмотреть багаж</button>
                        </div>
                    </Panel>
                </aside>
            </main>

            {/* Mobile Layout */}
            <main className="flex-1 flex flex-col gap-2 p-2 min-h-0 md:hidden">
                <Panel title="INSPECTION DESK" className="flex-shrink-0">
                    <div className="flex items-center justify-center text-center gap-4">
                        <img src={currentTraveler.documents.passport?.photoUrl} alt="Traveler" className="h-24 w-24 border-2 border-black object-cover bg-slate-800" />
                        <p className="text-base text-white italic">"{currentTraveler.dialogue}"</p>
                    </div>
                </Panel>
                <div className="bg-[#414a5a] border border-[#5a6477] flex-1 min-h-0">
                    <DocumentViewer traveler={currentTraveler} activeDocType={activeDoc} today={inGameDate} />
                </div>
                <Panel title="TRAVELER DOSSIER & TOOLS" className="flex-shrink-0">
                    <div className="text-base mb-2">ИМЯ: <span className="text-white">{currentTraveler.name}</span></div>
                    <div className="grid grid-cols-2 gap-2 mb-2">
                        {travelerDocs.passport && <button onClick={() => handleDocSelect('passport')} className={`w-full text-left p-2 text-sm transition-colors ${activeDoc === 'passport' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Паспорт</button>}
                        {travelerDocs.entryPermit && <button onClick={() => handleDocSelect('entryPermit')} className={`w-full text-left p-2 text-sm transition-colors ${activeDoc === 'entryPermit' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Разрешение</button>}
                        {travelerDocs.idCard && <button onClick={() => handleDocSelect('idCard')} className={`w-full text-left p-2 text-sm transition-colors ${activeDoc === 'idCard' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Уд. личности</button>}
                        {travelerDocs.medicalPass && <button onClick={() => handleDocSelect('medicalPass')} className={`w-full text-left p-2 text-sm transition-colors ${activeDoc === 'medicalPass' ? 'bg-[#f3d994] text-black' : 'bg-[#343c4a] hover:bg-slate-600'}`}>Мед. пропуск</button>}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                            <button onClick={() => handleInspection('seal')} disabled={!activeDoc || !travelerDocs || !(travelerDocs[activeDoc as keyof typeof travelerDocs] as any)?.seal} className="w-full text-center p-2 text-xs bg-[#343c4a] hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500">Печать</button>
                            <button onClick={() => handleInspection('fingerprint')} disabled={!activeDoc || !travelerDocs || !(travelerDocs[activeDoc as keyof typeof travelerDocs] as any)?.fingerprint} className="w-full text-center p-2 text-xs bg-[#343c4a] hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500">Отпечатки</button>
                            <button onClick={() => handleInspection('baggage')} disabled={!currentTraveler.hasBaggage} className="w-full text-center p-2 text-xs bg-[#343c4a] hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500">Багаж</button>
                    </div>
                </Panel>
            </main>
         </>
      )}

      <footer className="grid grid-cols-12 gap-2 md:gap-4 px-2 md:px-4 pb-2 md:pb-4">
        <div className="col-span-12 md:col-start-4 md:col-span-8 grid grid-cols-3 gap-2 md:gap-4">
             <button onClick={() => handleProcessTraveler('deny')} className="text-lg md:text-2xl bg-[#b83333] text-black p-2 md:p-4 flex items-center justify-center gap-2 hover:bg-red-500 transition-all duration-150 border-2 border-black hover:scale-105 active:scale-95">
                 <CrossIcon /> ОТКАЗАТЬ
             </button>
              <button onClick={() => handleProcessTraveler('detain')} className="text-lg md:text-2xl bg-[#e28a4a] text-black p-2 md:p-4 flex items-center justify-center gap-2 hover:bg-orange-400 transition-all duration-150 border-2 border-black hover:scale-105 active:scale-95">
                 <HandcuffsIcon /> ЗАДЕРЖАТЬ
             </button>
             <button onClick={() => handleProcessTraveler('approve')} className="text-lg md:text-2xl bg-[#33b866] text-black p-2 md:p-4 flex items-center justify-center gap-2 hover:bg-green-500 transition-all duration-150 border-2 border-black hover:scale-105 active:scale-95">
                 <CheckIcon /> ОДОБРИТЬ
             </button>
        </div>
      </footer>
    </div>
  );
};

export default GameScreen;