import React from 'react';
import { ENDINGS } from '../constants';
import type { EndingType } from '../types';

type EndingScreenProps = {
  ending: EndingType;
  onRestart: () => void;
};

const EndingScreen: React.FC<EndingScreenProps> = ({ ending, onRestart }) => {
  const endingDetails = ENDINGS[ending] || { title: "Конец игры", description: "Ваше путешествие подошло к концу." };

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-black text-slate-300 p-8 text-center">
      <h1 className="font-display text-5xl md:text-7xl text-red-600 mb-4 animate-pulse tracking-widest">{endingDetails.title}</h1>
      <p className="max-w-xl text-lg md:text-xl mb-8 leading-relaxed text-[#f3d994]">
        {endingDetails.description}
      </p>
      <button
        onClick={onRestart}
        className="font-display text-2xl md:text-3xl bg-[#414a5a] text-[#f3d994] px-8 py-3 border-2 border-[#5a6477] hover:bg-slate-600 hover:border-[#f3d994] transition-colors"
      >
        ПОПРОБОВАТЬ СНОВА
      </button>
    </div>
  );
};

export default EndingScreen;