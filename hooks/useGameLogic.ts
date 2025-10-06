import { useState, useCallback, useMemo, useEffect } from 'react';
import type { GameState, Decision, Traveler, EndingType, Difficulty, Rule, SaveSlot, MoralEvent, MoralEventChoice, FamilyStatus } from '../types';
import { INITIAL_GAME_STATE, MAX_DAY, DIFFICULTY_SETTINGS, BASE_TRAVELER_COUNT, INITIAL_DAY_RULES, RULE_POOL, MORAL_EVENTS_POOL } from '../constants';
import { isCorrectDecision, getDailyEvent, getDailyTravelers, getDailyWantedList, getDailyContrabandList } from '../utils/helpers';
import { playApprove, playDeny, playDetain } from '../utils/audio';

const SAVE_GAME_PREFIX = 'borderline-truth-savegame-';
const MAX_SAVE_SLOTS = 3;


export const useGameLogic = () => {
    const [difficulty, setDifficulty] = useState<Difficulty>('normal');
    const [gameState, setGameState] = useState<GameState>(() => {
        // Initialize with empty state and populate after mount to avoid circular dependency issues
        return INITIAL_GAME_STATE(difficulty);
    });
    const [activeSlot, setActiveSlot] = useState<number | null>(null);

    const settings = useMemo(() => DIFFICULTY_SETTINGS[difficulty], [difficulty]);
    
    const setupNewGame = useCallback((newDifficulty: Difficulty) => {
        setDifficulty(newDifficulty);
        const baseState = INITIAL_GAME_STATE(newDifficulty);
        const day = 1;
        const rules = INITIAL_DAY_RULES[day] || [];
        const wanted = getDailyWantedList(day);
        const contraband = getDailyContrabandList(day);
        const travelers = getDailyTravelers(day, rules, wanted, BASE_TRAVELER_COUNT, contraband);

        setGameState({
            ...baseState,
            day: day,
            dailyRules: rules,
            wantedList: wanted,
            dailyContraband: contraband,
            travelersToday: travelers,
            dailyNarrative: "Первый день. Пока всё спокойно. Только граждане Арстотцки могут пересекать границу."
        });

    }, []);

    // Effect to setup game on initial load
    useEffect(() => {
        if (gameState.travelersToday.length === 0 && gameState.phase === 'playing') {
            setupNewGame(difficulty);
        }
    }, []);


    const resetGame = useCallback((newDifficulty: Difficulty = 'normal') => {
        setupNewGame(newDifficulty);
        setActiveSlot(null);
    }, [setupNewGame]);
    
    const getSaveSlots = useCallback((): SaveSlot[] => {
        const slots: SaveSlot[] = [];
        for (let i = 1; i <= MAX_SAVE_SLOTS; i++) {
            try {
                const data = localStorage.getItem(`${SAVE_GAME_PREFIX}${i}`);
                if (data) {
                    const { gameState: savedState, difficulty: savedDifficulty } = JSON.parse(data);
                    slots.push({
                        slot: i,
                        day: savedState.day,
                        money: savedState.money,
                        difficulty: savedDifficulty,
                        saveDate: savedState.saveDate || new Date().toISOString(),
                    });
                }
            } catch (error) {
                console.error(`Failed to parse save slot ${i}`, error);
            }
        }
        return slots.sort((a, b) => new Date(b.saveDate).getTime() - new Date(a.saveDate).getTime());
    }, []);

    const saveGame = useCallback((slot: number) => {
        if (slot < 1 || slot > MAX_SAVE_SLOTS) {
            console.error("Invalid save slot");
            return false;
        }
        try {
            const stateToSave = {
                ...gameState,
                saveDate: new Date().toISOString(),
            };
            const data = JSON.stringify({ gameState: stateToSave, difficulty });
            localStorage.setItem(`${SAVE_GAME_PREFIX}${slot}`, data);
            setActiveSlot(slot);
            return true;
        } catch (error) {
            console.error("Failed to save game", error);
            return false;
        }
    }, [gameState, difficulty]);

    const loadGame = useCallback((slot: number) => {
        if (slot < 1 || slot > MAX_SAVE_SLOTS) {
            console.error("Invalid save slot");
            return false;
        }
        try {
            const data = localStorage.getItem(`${SAVE_GAME_PREFIX}${slot}`);
            if (data) {
                const { gameState: loadedState, difficulty: loadedDifficulty } = JSON.parse(data);

                // Add defaults for new properties if they don't exist in save
                if (loadedState.seenMoralEvents === undefined) {
                    loadedState.seenMoralEvents = [];
                }
                if (loadedState.activeMoralEvent === undefined) {
                    loadedState.activeMoralEvent = null;
                }
                
                // Re-hydrate rules with their check functions, which are lost in JSON serialization.
                if (loadedState.dailyRules) {
                    loadedState.dailyRules = loadedState.dailyRules
                        .map((rule: { id: string }) => RULE_POOL.find(r => r.id === rule.id))
                        .filter((rule): rule is Rule => !!rule); // Filter out any not found and fix type
                }

                setDifficulty(loadedDifficulty || 'normal');
                setGameState(loadedState);
                setActiveSlot(slot);
                return true;
            }
        } catch (error) {
            console.error("Failed to load game", error);
        }
        return false;
    }, []);
    
    const deleteSave = useCallback((slot: number) => {
        if (slot < 1 || slot > MAX_SAVE_SLOTS) {
            console.error("Invalid save slot");
            return;
        }
        try {
            localStorage.removeItem(`${SAVE_GAME_PREFIX}${slot}`);
        } catch (error) {
            console.error("Failed to delete save", error);
        }
    }, []);

    const processTraveler = useCallback((decision: Decision) => {
        const traveler = gameState.travelersToday[gameState.currentTravelerIndex];
        if (!traveler) return;

        const correct = isCorrectDecision(traveler, decision, gameState.day, gameState.dailyRules);

        if (decision === 'approve') playApprove();
        else if (decision === 'deny') playDeny();
        else playDetain();

        setGameState(prev => {
            let newMoney = prev.money;
            let newMistakes = prev.mistakes;
            let newStoryFlags = { ...prev.storyFlags };

            if (correct) {
                if (decision === 'detain') {
                    newMoney += settings.DETAIN_BONUS;
                } else {
                    newMoney += settings.SALARY_PER_PERSON;
                }
            } else { // Incorrect decision
                newMistakes += 1;
                if (decision === 'detain') { // Wrongful detention
                    newMoney -= settings.FINE_PER_MISTAKE * 2; // Harsher penalty
                } else if (traveler.isWanted && decision === 'approve') { // Letting a criminal in
                    newMoney -= settings.FINE_PER_MISTAKE * 2; // Harsher penalty
                } else { // Standard mistake
                    newMoney -= settings.FINE_PER_MISTAKE;
                }
            }

            // Handle story flags
            if (traveler.storyKey === 'helpedResistance' && decision === 'approve') {
                newStoryFlags.helpedResistance += 1;
            }


            const isGameOver = newMistakes >= 3;
            if (isGameOver) {
                 return {
                    ...prev,
                    money: newMoney,
                    mistakes: newMistakes,
                    phase: 'game_over',
                    ending: 'ARRESTED',
                };
            }

            return {
                ...prev,
                money: newMoney,
                mistakes: newMistakes,
                storyFlags: newStoryFlags,
                currentTravelerIndex: prev.currentTravelerIndex + 1,
            };
        });
    }, [gameState.currentTravelerIndex, gameState.day, gameState.travelersToday, gameState.dailyRules, settings]);

    const applyExpenses = useCallback((choices: { food: boolean; heat: boolean; medicine: boolean }) => {
        setGameState(prev => {
            let newMoney = prev.money - settings.DAILY_EXPENSES.rent;
            let health = prev.familyStatus.health;

            if (choices.food) newMoney -= settings.DAILY_EXPENSES.food;
            if (choices.heat) newMoney -= settings.DAILY_EXPENSES.heat;
            if (choices.medicine) newMoney -= settings.DAILY_EXPENSES.medicine;

            const newFamilyStatus = {
                food: choices.food,
                heat: choices.heat,
                health: prev.familyStatus.health,
            };

            // Determine health changes
            if (!choices.food || !choices.heat) {
                health = health === 'good' ? 'fair' : 'poor';
            }
            if(health === 'sick' && !choices.medicine) {
                // Game Over
                 return {
                    ...prev,
                    phase: 'game_over',
                    ending: 'FAMILY_SICK'
                 }
            }
            if (health !== 'good' && choices.medicine) {
                health = 'good';
            }
            if (prev.familyStatus.health === 'poor' && !choices.food && !choices.heat) {
                 health = 'sick';
            }

            newFamilyStatus.health = health;


            return {
                ...prev,
                money: newMoney,
                familyStatus: newFamilyStatus
            };
        });
    }, [settings]);

    const startNextDay = useCallback(() => {
        setGameState(prev => {
            const nextDay = prev.day + 1;
            
            // --- MORAL EVENT TRIGGER ---
            let moralEvent: MoralEvent | null = null;
            if (nextDay >= 2 && Math.random() < 0.5) { // 50% chance from day 2
                const possibleEvents = MORAL_EVENTS_POOL.filter(
                    event => nextDay >= event.minDay && !prev.seenMoralEvents.includes(event.id)
                );
                if (possibleEvents.length > 0) {
                    moralEvent = possibleEvents[Math.floor(Math.random() * possibleEvents.length)];
                }
            }

            const event = getDailyEvent(nextDay);
            
            let dailyRules: Rule[] = [];
            
            if (INITIAL_DAY_RULES[nextDay]) {
                dailyRules = INITIAL_DAY_RULES[nextDay];
            } else {
                const shuffledRules = [...RULE_POOL].sort(() => 0.5 - Math.random());
                const ruleCount = Math.min(shuffledRules.length, 2 + Math.floor(nextDay / 4)); 
                dailyRules = shuffledRules.slice(0, ruleCount);
                
                const expiryRule = RULE_POOL.find(r => r.id === 'CHECK_PASSPORT_EXPIRY');
                if (expiryRule && !dailyRules.some(r => r.id === 'CHECK_PASSPORT_EXPIRY')) {
                    dailyRules.push(expiryRule);
                }
            }
            
            const newRules = event ? [...new Set([...dailyRules, ...event.rulesToAdd])] : dailyRules;
            const newWantedList = getDailyWantedList(nextDay);
            const newContrabandList = getDailyContrabandList(nextDay);
            const travelerCount = BASE_TRAVELER_COUNT + (event ? event.travelerCountModifier : 0);
            const narrative = event ? event.narrative : "Обычный день на границе. Следуйте инструкциям.";
            
            const newTravelers = getDailyTravelers(nextDay, newRules, newWantedList, Math.max(3, travelerCount), newContrabandList, event?.dialoguePool);
            
            const newState: GameState = {
                ...prev,
                day: nextDay,
                mistakes: 0,
                currentTravelerIndex: 0,
                travelersToday: newTravelers,
                dailyRules: newRules,
                dailyNarrative: narrative,
                wantedList: newWantedList,
                dailyContraband: newContrabandList,
                activeMoralEvent: moralEvent,
                seenMoralEvents: moralEvent ? [...prev.seenMoralEvents, moralEvent.id] : prev.seenMoralEvents,
            };
            
            if (activeSlot !== null) {
                try {
                    const stateToSave = {
                        ...newState,
                        saveDate: new Date().toISOString(),
                    };
                    const data = JSON.stringify({ gameState: stateToSave, difficulty });
                    localStorage.setItem(`${SAVE_GAME_PREFIX}${activeSlot}`, data);
                } catch(e) { console.error("Autosave failed", e)}
            }
            return newState;
        });
    }, [difficulty, activeSlot]);
    
    const resolveMoralEvent = useCallback((choice: MoralEventChoice) => {
        setGameState(prev => {
            if (!prev.activeMoralEvent) return prev;

            const { consequence } = choice;
            const newState = { ...prev };

            // Apply consequences
            if (consequence.money) {
                newState.money += consequence.money;
            }
            if (consequence.storyFlags) {
                const newFlags = { ...newState.storyFlags };
                for (const key in consequence.storyFlags) {
                    const flag = consequence.storyFlags[key];
                    if (flag.operation === 'add') {
                        newFlags[key] = (newFlags[key] || 0) + flag.value;
                    } else {
                        newFlags[key] = flag.value;
                    }
                }
                newState.storyFlags = newFlags;
            }
            if (consequence.familyHealth && consequence.familyHealth !== 'nochange') {
                const healthOrder: FamilyStatus['health'][] = ['sick', 'poor', 'fair', 'good'];
                const currentHealthIndex = healthOrder.indexOf(newState.familyStatus.health);
                if (consequence.familyHealth === 'improve' && currentHealthIndex < healthOrder.length - 1) {
                    newState.familyStatus = { ...newState.familyStatus, health: healthOrder[currentHealthIndex + 1] };
                } else if (consequence.familyHealth === 'worsen' && currentHealthIndex > 0) {
                     newState.familyStatus = { ...newState.familyStatus, health: healthOrder[currentHealthIndex - 1] };
                }
            }
            if (consequence.addRuleIds) {
                const rulesToAdd = consequence.addRuleIds
                    .map(id => RULE_POOL.find(r => r.id === id))
                    .filter((r): r is Rule => !!r);
                
                if (rulesToAdd.length > 0) {
                    const newRules = [...newState.dailyRules];
                    rulesToAdd.forEach(rule => {
                        if (!newRules.some(r => r.id === rule.id)) {
                            newRules.push(rule);
                        }
                    });
                    newState.dailyRules = newRules;
                }
            }

            return newState;
        });
    }, []);

    const dismissMoralEvent = useCallback(() => {
        setGameState(prev => ({ ...prev, activeMoralEvent: null }));
    }, []);
    
    const endGame = useCallback((ending: EndingType) => {
        if (activeSlot !== null) {
            localStorage.removeItem(`${SAVE_GAME_PREFIX}${activeSlot}`);
        }
        setGameState(prev => ({
            ...prev,
            phase: 'game_over',
            ending,
        }));
    }, [activeSlot]);

    const currentTraveler = useMemo<Traveler | null>(() => {
        return gameState.travelersToday[gameState.currentTravelerIndex] || null;
    }, [gameState.currentTravelerIndex, gameState.travelersToday]);

    return {
        gameState,
        difficulty,
        currentTraveler,
        maxDay: MAX_DAY,
        settings,
        processTraveler,
        applyExpenses,
        startNextDay,
        resetGame,
        endGame,
        saveGame,
        loadGame,
        getSaveSlots,
        deleteSave,
        resolveMoralEvent,
        dismissMoralEvent,
    };
};