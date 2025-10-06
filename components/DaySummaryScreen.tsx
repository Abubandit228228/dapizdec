import React, { useState, useMemo } from 'react';
import type { useGameLogic } from '../hooks/useGameLogic';
import { getFamilyNarrative } from '../utils/helpers';

type DaySummaryScreenProps = {
  game: ReturnType<typeof useGameLogic>;
  onNextDay: () => void;
};

const DaySummaryScreen: React.FC<DaySummaryScreenProps> = ({ game, onNextDay }) => {
  const { gameState, settings, applyExpenses, maxDay, difficulty } = game;
  const DAILY_EXPENSES = settings.DAILY_EXPENSES;

  const [payFood, setPayFood] = useState(true);
  const [payHeat, setPayHeat] = useState(true);
  const [payMedicine, setPayMedicine] = useState(gameState.familyStatus.health === 'poor' || gameState.familyStatus.health === 'sick');
  
  const earnings = useMemo(() => {
    const travelerCount = gameState.currentTravelerIndex;
    const correctDecisions = travelerCount - gameState.mistakes;
    return correctDecisions > 0 ? correctDecisions * settings.SALARY_PER_PERSON : 0;
  }, [gameState, settings]);

  const fines = useMemo(() => {
    return gameState.mistakes * settings.FINE_PER_MISTAKE;
  }, [gameState.mistakes, settings]);

  const totalExpenses = useMemo(() => {
    let total = DAILY_EXPENSES.rent;
    if (payFood) total += DAILY_EXPENSES.food;
    if (payHeat) total += DAILY_EXPENSES.heat;
    if (payMedicine && (gameState.familyStatus.health === 'poor' || gameState.familyStatus.health === 'sick')) total += DAILY_EXPENSES.medicine;
    return total;
  }, [payFood, payHeat, payMedicine, gameState.familyStatus.health, DAILY_EXPENSES]);

  const endOfDayBalance = gameState.money - totalExpenses;

  const handleContinue = () => {
    applyExpenses({ 
        food: payFood, 
        heat: payHeat, 
        medicine: payMedicine && (gameState.familyStatus.health === 'poor' || gameState.familyStatus.health === 'sick') 
    });
    // Autosave happens inside startNextDay in the hook now
    onNextDay();
  };
  
  const getFamilyHealthStatus = (status: 'good' | 'fair' | 'poor' | 'sick') => {
      switch (status) {
          case 'good': return 'ХОРОШЕЕ';
          case 'fair': return 'УДОВЛ.';
          case 'poor': return 'ПЛОХОЕ';
          case 'sick': return 'БОЛЕЗНЬ';
          default: return '';
      }
  }

  const familyNarrative = getFamilyNarrative(gameState.familyStatus);
  
  return (
    <div className="flex items-center justify-center h-screen bg-black/80 text-[#f3d994] p-2 md:p-4">
      <div className="w-full max-w-2xl bg-[#283141] border-2 border-[#f3d994] p-4 md:p-8 shadow-lg">
        <h1 className="font-display text-3xl md:text-5xl text-center mb-2">КОНЕЦ ДНЯ {gameState.day}</h1>
        <p className="text-center text-sm md:text-base text-yellow-200 italic mb-6">"{gameState.dailyNarrative}"</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-6 text-base md:text-xl">
            {/* Financial Summary */}
            <div>
                <h2 className="font-display text-xl md:text-2xl text-white border-b border-[#5a6477] mb-2">ФИНАНСОВЫЙ ОТЧЁТ</h2>
                <div className="flex justify-between"><span>Зарплата:</span> <span className="text-green-400">+${earnings}</span></div>
                <div className="flex justify-between"><span>Штрафы:</span> <span className="text-red-500">-${fines}</span></div>
                <div className="flex justify-between border-t border-[#5a6477] mt-1 pt-1"><span>Чистый доход:</span> <span className="font-bold text-white">${earnings - fines}</span></div>
                <div className="flex justify-between mt-2"><span>Остаток средств:</span> <span className="font-bold text-white">${gameState.money}</span></div>
            </div>

            {/* Expenses */}
             <div>
                <h2 className="font-display text-xl md:text-2xl text-white border-b border-[#5a6477] mb-2">РАСХОДЫ</h2>
                <div className="flex justify-between"><span>Аренда:</span> <span className="text-red-400">-${DAILY_EXPENSES.rent}</span></div>
                 <ExpenseToggle label="Еда" cost={DAILY_EXPENSES.food} checked={payFood} onChange={setPayFood} canAfford={gameState.money - (totalExpenses - (payFood ? DAILY_EXPENSES.food:0)) >= DAILY_EXPENSES.food} />
                 <ExpenseToggle label="Отопление" cost={DAILY_EXPENSES.heat} checked={payHeat} onChange={setPayHeat} canAfford={gameState.money - (totalExpenses - (payHeat ? DAILY_EXPENSES.heat:0)) >= DAILY_EXPENSES.heat} />
                 { (gameState.familyStatus.health === 'poor' || gameState.familyStatus.health === 'sick') &&
                  <ExpenseToggle label="Лекарство" cost={DAILY_EXPENSES.medicine} checked={payMedicine} onChange={setPayMedicine} canAfford={gameState.money - (totalExpenses - (payMedicine ? DAILY_EXPENSES.medicine:0)) >= DAILY_EXPENSES.medicine} />
                 }
            </div>

            <div className="col-span-1 md:col-span-2 mt-4">
                <h2 className="font-display text-xl md:text-2xl text-white border-b border-[#5a6477] mb-2">ДОМАШНИЙ ОТЧЁТ</h2>
                <p className={`italic text-base md:text-lg ${familyNarrative.color}`}>{familyNarrative.text}</p>
            </div>
        </div>

        <div className="border-t-2 border-[#f3d994] pt-4">
             <div className="flex flex-col md:flex-row justify-between items-center text-base md:text-xl mb-4">
                <p>Состояние семьи: <span className={`font-bold ${
                    gameState.familyStatus.health === 'good' ? 'text-green-400' : 
                    gameState.familyStatus.health === 'fair' ? 'text-yellow-400' : 'text-red-500'}`}>{getFamilyHealthStatus(gameState.familyStatus.health)}</span></p>
                <div className="text-right mt-2 md:mt-0">
                    <p>Всего расходов: <span className="text-red-400">${totalExpenses}</span></p>
                    <p>Баланс: <span className={`font-bold ${endOfDayBalance >= 0 ? 'text-green-400' : 'text-red-500'}`}>${endOfDayBalance}</span></p>
                </div>
            </div>
            
            <button 
              onClick={handleContinue}
              disabled={endOfDayBalance < 0}
              className="w-full font-display text-2xl md:text-3xl bg-[#f3d994] text-black px-8 py-3 hover:bg-yellow-200 transition-colors disabled:bg-slate-600 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              {difficulty !== 'endless' && gameState.day >= maxDay ? 'ЗАВЕРШИТЬ СМЕНУ' : `НАЧАТЬ ДЕНЬ ${gameState.day + 1}`}
            </button>
             {endOfDayBalance < 0 && <p className="text-red-500 text-center mt-2">Вы не можете позволить себе эти расходы.</p>}
        </div>
      </div>
    </div>
  );
};


const ExpenseToggle: React.FC<{label: string, cost: number, checked: boolean, onChange: (checked: boolean) => void, canAfford: boolean}> = ({label, cost, checked, onChange, canAfford}) => {
    return (
        <div className="flex justify-between items-center">
            <label htmlFor={`pay${label}`} className="flex items-center space-x-2 cursor-pointer">
                <input 
                    type="checkbox" 
                    id={`pay${label}`} 
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    disabled={!checked && !canAfford}
                    className="form-checkbox h-5 w-5 bg-slate-700 border-[#5a6477] text-[#f3d994] focus:ring-[#f3d994] cursor-pointer"
                />
                <span>{label}:</span>
            </label>
            <span className={checked ? 'text-red-400' : 'text-slate-500'}>-${cost}</span>
        </div>
    );
};

export default DaySummaryScreen;