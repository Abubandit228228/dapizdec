import type { Traveler, Decision, Rule, Documents, DiscrepancyGenerator, FamilyStatus, WantedCriminal, DailyEvent, ContrabandItem, Seal, Fingerprint, BaggageItem } from '../types';
import { NATIONS, ARSTOTZKAN_FIRST_NAMES, ARSTOTZKAN_LAST_NAMES, FOREIGN_FIRST_NAMES, FOREIGN_LAST_NAMES, CITIES, PURPOSES, RULE_POOL, INITIAL_DAY_RULES, DAILY_EVENTS_POOL, DIALOGUE_POOLS, CONTRABAND_ITEMS, NORMAL_BAGGAGE_ITEMS } from '../constants';

// --- DATE HELPERS ---
const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
const subDays = (date: Date, days: number): Date => new Date(date.getTime() - days * 24 * 60 * 60 * 1000);
export const formatDate = (date: Date): string => date.toISOString().split('T')[0];
export const START_DATE = new Date('2024-07-20T00:00:00Z');
export const getInGameDate = (day: number): Date => addDays(START_DATE, day - 1);


// --- RANDOMNESS HELPERS ---
const randomElement = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const chance = (percent: number) => Math.random() < percent / 100;

// A simple, seeded random number generator for determinism
const mulberry32 = (a: number) => {
    return function() {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}
const getSeededRand = (seed: string) => {
    let numSeed = 0;
    for (let i = 0; i < seed.length; i++) {
        numSeed = (numSeed + seed.charCodeAt(i) * (i + 1)) % 10000;
    }
    return mulberry32(numSeed);
}

// --- SVG ASSET GENERATORS ---

export const generateSeal = (seed: string, isForged: boolean): Seal => {
    const rand = getSeededRand(seed);
    const color = '#3a5a9c'; // Official seal blue
    const text = isForged && rand() > 0.5 ? "ARSTOZKA" : "ARSTOTZKA"; // Misspelling discrepancy
    const starCount = isForged && rand() > 0.5 ? 4 : 5; // Star count discrepancy

    const points = [];
    if (text !== "ARSTOTZKA") points.push({ x: 50, y: 18, r: 15 });
    if (starCount !== 5) points.push({ x: 50, y: 75, r: 10 });

    let svg = `<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <style>.txt{ font: bold 12px monospace; fill: ${color}; text-anchor: middle; }</style>
        <circle cx="50" cy="50" r="48" fill="none" stroke="${color}" stroke-width="2"/>
        <path id="t" d="M 25 70 A 30 30 0 1 1 75 70" fill="none"/>
        <text class="txt"><textPath href="#t" startOffset="50%">${text} MINISTRY</textPath></text>
        <path d="M50 30 L55 45 L70 45 L60 55 L65 70 L50 60 L35 70 L40 55 L30 45 L45 45 Z" fill="${color}"/>`;

    for (let i = 0; i < starCount; i++) {
        const angle = (i / starCount) * 2 * Math.PI + Math.PI / 2;
        const x = 50 + 25 * Math.cos(angle);
        const y = 50 + 25 * Math.sin(angle);
        svg += `<path d="M${x} ${y-3} L${x+1} ${y-1} L${x+3} ${y} L${x+1} ${y+1} L${x} ${y+3} L${x-1} ${y+1} L${x-3} ${y} L${x-1} ${y-1}Z" fill="${color}"/>`;
    }
    svg += `</svg>`;
    
    return { url: `data:image/svg+xml;base64,${btoa(svg)}`, isForged, discrepancyPoints: points };
};

export const generateFingerprint = (seed: string, isMismatch: boolean): Fingerprint => {
    const rand = getSeededRand(seed);
    const color = '#333';
    let paths = '';
    const points = [];

    for (let i = 1; i < 8; i++) {
        let path = `M ${30 + i*2} 20`;
        let y = 20;
        while(y < 80) {
            y += 5;
            const xOffset = Math.sin(y / 10 + i) * (i * 1.5) + rand() * 4 - 2;
            path += ` L ${30 + i*2 + xOffset} ${y}`;
        }
        paths += `<path d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
    }

    if (isMismatch) {
        const breakY = 50 + rand()*10;
        const breakX = 38 + rand()*4;
        paths += `<circle cx="${breakX}" cy="${breakY}" r="3" fill="${color}" />`; // Add a whorl discrepancy
        points.push({ x: breakX, y: breakY, r: 5 });
    }

    const svg = `<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
    return { url: `data:image/svg+xml;base64,${btoa(svg)}`, isMismatch, discrepancyPoints: points };
}

export const generateItemIcon = (name: string): string => {
    let path = '';
    switch (name) {
        case 'Оружие': path = '<path d="M2 10 L12 10 L15 6 L20 6 L20 12 L18 12 L18 15 L14 15 L12 11 Z" stroke="#333" stroke-width="1.5" fill="#aaa"/><path d="M10 10 L10 15 L8 17 L6 15 L6 10" stroke="#333" stroke-width="1.5" fill="#7a5230"/>'; break;
        case 'Наркотики': path = '<rect x="4" y="8" width="16" height="8" rx="2" fill="#fff" stroke="#333" stroke-width="1.5"/><path d="M6 12 L10 12 M14 12 L18 12" stroke="#e53e3e" stroke-width="1.5"/>'; break;
        case 'Контрафакт': path = '<circle cx="12" cy="12" r="8" fill="#fefcbf" stroke="#333" stroke-width="1.5"/><path d="M10 14 Q12 16 14 14" stroke="#333" stroke-width="1.5" fill="none"/><path d="M9 9 L10 10 M14 9 L15 10" stroke="#333" stroke-width="1.5" fill="none"/>'; break;
        case 'Запрещенная литература': path = '<rect x="4" y="4" width="16" height="18" fill="#2d3748" stroke="#333" stroke-width="1.5"/><path d="M8 8 L12 14 L16 8" stroke="#e53e3e" stroke-width="2" fill="none"/>'; break;
        case 'Одежда': path = '<path d="M4 4 L20 4 L18 20 L6 20 Z" fill="#a0aec0" stroke="#333" stroke-width="1.5"/><path d="M10 4 Q12 8 14 4" fill="none" stroke="#333" stroke-width="1.5"/>'; break;
        case 'Книга': path = '<rect x="4" y="4" width="16" height="18" fill="#7a5230" stroke="#333" stroke-width="1.5"/><rect x="6" y="6" width="10" height="4" fill="#f3d994"/>'; break;
        case 'Еда': path = '<path d="M18 14 A 6 6 0 1 1 6 14 A 8 8 0 1 1 18 14" fill="#f56565" stroke="#333" stroke-width="1.5"/><path d="M14 8 Q12 4 10 7" stroke="#48bb78" stroke-width="1.5" fill="none"/>'; break;
        case 'Сувенир': path = '<path d="M12 2 L16 10 L12 20 L8 10 Z" fill="#ecc94b" stroke="#333" stroke-width="1.5"/>'; break;
        case 'Электроника': path = '<rect x="5" y="6" width="14" height="12" rx="1" fill="#4a5568" stroke="#333" stroke-width="1.5"/><rect x="7" y="8" width="10" height="8" fill="#4fd1c5"/>'; break;
        default: path = '<circle cx="12" cy="12" r="8" fill="#cbd5e0" stroke="#333" stroke-width="1.5"/>';
    }
    const svg = `<svg width="50" height="50" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${path}</svg>`;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
}

// Function to generate a pixelated avatar as a data URL, ensuring offline capability
export const generateAvatar = (seed: string): string => {
    // Create a numeric seed from the input string for determinism
    const rand = getSeededRand(seed);

    const size = 10; // 10x10 grid
    const pixels = Array(size * size).fill('transparent');

    // Skin tone
    const skinTones = ['#f2d5b1', '#e5c29f', '#c9a687', '#a17c60', '#6a4f41'];
    const skinTone = skinTones[Math.floor(rand() * skinTones.length)];

    // Hair color
    const hairColors = ['#1a1a1a', '#4d3319', '#996633', '#b38600', '#666666', '#333'];
    const hairColor = hairColors[Math.floor(rand() * hairColors.length)];
    
    // Fill face shape
    for (let y = 3; y < 9; y++) {
        for (let x = 2; x < 8; x++) {
            if (y === 3 && (x < 3 || x > 6)) continue;
            if (y === 8 && (x < 3 || x > 6)) continue;
            pixels[y * size + x] = skinTone;
        }
    }

    // Add hair
    const hairStyle = Math.floor(rand() * 3);
    if (hairStyle === 0) { // Short
        for(let y=1; y<4; y++) for(let x=2; x<8; x++) pixels[y * size + x] = hairColor;
    } else if (hairStyle === 1) { // Mid
        for(let y=1; y<4; y++) for(let x=1; x<9; x++) pixels[y * size + x] = hairColor;
        if(rand() > 0.5) { pixels[4 * size + 1] = hairColor; pixels[4 * size + 8] = hairColor; }
    } else { // Bald-ish
         for(let y=2; y<4; y++) for(let x=2; x<8; x++) if(rand() > 0.6) pixels[y * size + x] = hairColor;
    }

    // Add eyes
    const eyeColor = '#1a1a1a';
    pixels[5 * size + 4] = eyeColor;
    pixels[5 * size + 6] = eyeColor;

    // Add mouth
    if (rand() > 0.3) {
       pixels[7 * size + 4] = '#994d4d';
       pixels[7 * size + 5] = '#994d4d';
       pixels[7 * size + 6] = '#994d4d';
    }

    // Create SVG string
    let svg = `<svg width="150" height="150" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" style="image-rendering: pixelated; shape-rendering: crispEdges;">`;
    pixels.forEach((color, i) => {
        if (color === 'transparent') return;
        const x = i % size;
        const y = Math.floor(i / size);
        svg += `<rect x="${x}" y="${y}" width="1" height="1" fill="${color}" />`;
    });
    svg += `</svg>`;

    return `data:image/svg+xml;base64,${btoa(svg)}`;
}


// --- EVENT GENERATION ---
export function getDailyEvent(day: number): DailyEvent | null {
    if (day < 2) return null; // No events on day 1
    if (chance(50)) { // 50% chance of an event each day
        const possibleEvents = DAILY_EVENTS_POOL.filter(event => day >= event.minDay);
        if (possibleEvents.length > 0) {
            return randomElement(possibleEvents);
        }
    }
    return null;
}

// --- WANTED CRIMINAL GENERATION ---
const WANTED_CRIMINALS_POOL: { name: string, reason: string }[] = [
    { name: "Виктор 'Змей' Петров", reason: "Контрабанда" },
    { name: "Анна 'Тень' Орлова", reason: "Шпионаж" },
    { name: "Иван 'Молот' Белов", reason: "Терроризм" },
    { name: "София 'Призрак' Волкова", reason: "Государственная измена" },
    { name: "Михаил 'Счетовод' Попов", reason: "Экономические преступления" },
];

export function getDailyWantedList(day: number): WantedCriminal[] {
    if (day < 3) return [];
    const count = day < 6 ? 1 : 2; // 1 criminal for days 3-5, then 2
    const shuffled = [...WANTED_CRIMINALS_POOL].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count).map(c => ({
        ...c,
        photoUrl: generateAvatar(c.name)
    }));
}

export function getDailyContrabandList(day: number): ContrabandItem[] {
    if (day < 4) return [];
    const shuffled = [...CONTRABAND_ITEMS].sort(() => 0.5 - Math.random());
    const count = day < 7 ? 1 : 2;
    return shuffled.slice(0, count).map(item => ({...item, icon: generateItemIcon(item.name)}));
}

// --- TRAVELER GENERATION ---
function generateRandomTraveler(id: string, dailyRules: Rule[], today: Date, dailyContraband: ContrabandItem[], dialoguePool?: string[]): Traveler {
    const isArstotzkan = chance(60);
    const nationality = isArstotzkan ? 'Arstotzka' : randomElement(NATIONS.filter(n => n !== 'Arstotzka'));
    
    const firstName = isArstotzkan ? randomElement(ARSTOTZKAN_FIRST_NAMES) : randomElement(FOREIGN_FIRST_NAMES);
    const lastName = isArstotzkan ? randomElement(ARSTOTZKAN_LAST_NAMES) : randomElement(FOREIGN_LAST_NAMES);
    const name = `${firstName} ${lastName}`;
    
    const dob = formatDate(new Date(randomInt(1960, 2000), randomInt(0, 11), randomInt(1, 28)));
    
    const issueDate = formatDate(subDays(today, randomInt(365, 3650)));
    const expiryDate = formatDate(addDays(today, randomInt(30, 1825)));

    const documents: Documents = {
        passport: {
            id: `P${randomInt(1000, 9999)}`,
            name, dob, nationality, issueDate, expiryDate,
            photoUrl: generateAvatar(id),
            cityOfIssuance: randomElement(CITIES),
            seal: generateSeal(id + 'passport', false),
            fingerprint: isArstotzkan ? generateFingerprint(id, false) : undefined,
        }
    };

    let purpose = randomElement(PURPOSES);

    if (dailyRules.some(r => r.id.includes('PERMIT')) && nationality !== 'Arstotzka') {
        documents.entryPermit = {
            id: `E${randomInt(1000, 9999)}`,
            name,
            passportId: documents.passport.id,
            purpose: purpose,
            duration: randomElement([30, 90, 180]),
            entryDate: formatDate(today),
            seal: generateSeal(id + 'permit', false)
        };
    }
     if (dailyRules.some(r => r.id.includes('ID_CARD')) && nationality === 'Arstotzka') {
        documents.idCard = {
             id: `ID${randomInt(1000, 9999)}`,
             name, dob,
             address: `${randomElement(CITIES)}, ${randomInt(1,100)}`,
             nationality,
             fingerprint: documents.passport?.fingerprint,
        };
    }
    if (dailyRules.some(r => r.id.includes('MEDICAL_PASS'))) {
        documents.medicalPass = {
            id: `M${randomInt(1000, 9999)}`,
            name, dob,
            vaccinationStatus: chance(80) ? 'VALID' : 'EXPIRED',
            issueDate: formatDate(subDays(today, randomInt(10, 300)))
        };
    }
    
    let dialogue;
    if (dialoguePool) {
        dialogue = randomElement(dialoguePool);
    } else {
        switch (purpose) {
            case 'Работа': dialogue = randomElement(DIALOGUE_POOLS.WORK); break;
            case 'Туризм': dialogue = randomElement(DIALOGUE_POOLS.TOURISM); break;
            case 'Посещение семьи': dialogue = randomElement(DIALOGUE_POOLS.FAMILY); break;
            default: dialogue = randomElement(DIALOGUE_POOLS.GENERAL);
        }
    }


    const hasBaggage = chance(30);
    let baggageContents: BaggageItem[] | undefined;
    let hasContraband = false;

    if (hasBaggage && dailyContraband.length > 0 && chance(25)) {
        hasContraband = true;
    }

    if (hasBaggage) {
        baggageContents = [];
        const itemCount = randomInt(2, 4);
        for(let i = 0; i < itemCount; i++) {
            const item = randomElement(NORMAL_BAGGAGE_ITEMS);
            baggageContents.push({ item: {...item, icon: generateItemIcon(item.name)}, isContraband: false });
        }
        if(hasContraband) {
            const contrabandItem = randomElement(dailyContraband);
            baggageContents.push({ item: contrabandItem, isContraband: true });
        }
    }


    return {
        id, name, documents,
        dialogue,
        reason: 'valid', // Initially valid
        discrepancies: [],
        hasBaggage,
        baggageContents,
        hasContraband
    };
}


// --- DISCREPANCY GENERATORS ---
const DISCREPANCY_GENERATORS: DiscrepancyGenerator[] = [
    // Expired Passport
    (t, today) => {
        if (!t.documents.passport) return null;
        t.documents.passport.expiryDate = formatDate(subDays(today, randomInt(1, 365)));
        return { traveler: t, discrepancy: "Срок действия паспорта истёк." };
    },
    // Mismatched Name
    (t) => {
        if (!t.documents.passport || !t.documents.entryPermit) return null;
        const wrongName = `${randomElement(ARSTOTZKAN_FIRST_NAMES)} ${randomElement(ARSTOTZKAN_LAST_NAMES)}`;
        t.documents.entryPermit.name = wrongName;
        return { traveler: t, discrepancy: "Несовпадение имени в документах." };
    },
    // Mismatched DOB
    (t) => {
        if (!t.documents.passport || !t.documents.idCard) return null;
        const wrongDob = formatDate(new Date(randomInt(1960, 2000), randomInt(0, 11), randomInt(1, 28)));
        t.documents.idCard.dob = wrongDob;
        return { traveler: t, discrepancy: "Несовпадение даты рождения." };
    },
    // Forged Seal
    (t) => {
        if (t.documents.passport?.seal) {
            t.documents.passport.seal = generateSeal(t.id + 'passport', true);
            return { traveler: t, discrepancy: "Поддельная печать на паспорте." };
        }
        return null;
    },
    // Mismatched Fingerprint
    (t) => {
        if (t.documents.passport?.fingerprint) {
            t.documents.passport.fingerprint = generateFingerprint(t.id, true);
             if(t.documents.idCard) t.documents.idCard.fingerprint = generateFingerprint(t.id, true);
            return { traveler: t, discrepancy: "Несовпадение отпечатков пальцев." };
        }
        return null;
    },
    // Missing required document
    (t, _today, rules) => {
        const newTraveler = JSON.parse(JSON.stringify(t));
        if (rules.some(r => r.id === 'REQUIRE_PERMIT_ALL') && newTraveler.documents.entryPermit) {
             delete newTraveler.documents.entryPermit;
             return { traveler: newTraveler, discrepancy: "Отсутствует разрешение на въезд." };
        }
        if (rules.some(r => r.id === 'REQUIRE_ID_CARD') && newTraveler.documents.idCard) {
            delete newTraveler.documents.idCard;
            return { traveler: newTraveler, discrepancy: "Отсутствует удостоверение личности." };
        }
         if (rules.some(r => r.id === 'REQUIRE_MEDICAL_PASS') && newTraveler.documents.medicalPass) {
            delete newTraveler.documents.medicalPass;
            return { traveler: newTraveler, discrepancy: "Отсутствует медицинский пропуск." };
        }
        return null;
    }
];

export function getDailyTravelers(day: number, rules: Rule[], wantedList: WantedCriminal[], count: number, dailyContraband: ContrabandItem[], dialoguePool?: string[]): Traveler[] {
    const queue: Traveler[] = [];
    const today = getInGameDate(day);

    for (let i = 0; i < count; i++) {
        let traveler = generateRandomTraveler(`${day}-${i}`, rules, today, dailyContraband, dialoguePool);
        
        // 40% chance of being invalid (if not carrying contraband)
        if (!traveler.hasContraband && chance(40)) {
            traveler.reason = 'invalid';
            
            // Try to make them invalid based on a daily rule first
            const ruleToViolate = randomElement(rules);
            let violationApplied = false;
            
            if (ruleToViolate.id.includes('NO_')) {
                const forbiddenNation = ruleToViolate.id.split('_')[1] || ruleToViolate.id.split('_')[1].split(' ')[0];
                 if(traveler.documents.passport) {
                  traveler.documents.passport.nationality = forbiddenNation;
                  traveler.discrepancies.push(ruleToViolate.check(traveler, today)!);
                  violationApplied = true;
                }
            } else if (ruleToViolate.id.includes('TOURISM')) {
                if(traveler.documents.entryPermit) {
                  traveler.documents.entryPermit.purpose = 'Туризм';
                  traveler.discrepancies.push(ruleToViolate.check(traveler, today)!);
                  violationApplied = true;
                }
            }

            if (!violationApplied) {
                 const generator = randomElement(DISCREPANCY_GENERATORS);
                 const result = generator(traveler, today, rules);
                 if (result) {
                     traveler = result.traveler;
                     traveler.discrepancies.push(result.discrepancy);
                 }
            }
        }
        queue.push(traveler);
    }

    // Inject wanted criminals
    for (const criminal of wantedList) {
        const indexToReplace = randomInt(1, count - 1);
        if (queue[indexToReplace]) {
            const baseTraveler = generateRandomTraveler(`${day}-W-${criminal.name}`, rules, today, []);
            queue[indexToReplace] = {
                ...baseTraveler,
                id: `W-${criminal.name}`, name: criminal.name, isWanted: true,
                documents: { ...baseTraveler.documents,
                    passport: { ...baseTraveler.documents.passport!, name: criminal.name, photoUrl: criminal.photoUrl }
                },
            };
        }
    }
    
    return queue;
}

export const isCorrectDecision = (traveler: Traveler, decision: Decision, day: number, rules: Rule[]): boolean => {
    const today = getInGameDate(day);

    let correctDecision: Decision;

    // Highest priority: wanted criminals and contraband must be detained.
    if (traveler.isWanted || traveler.hasContraband) {
        correctDecision = 'detain';
    } else {
        // Check for any rule violations or data discrepancies.
        let isInvalid = traveler.discrepancies.length > 0;
        if (!isInvalid) {
            for (const rule of rules) {
                if (rule.check(traveler, today)) {
                    isInvalid = true;
                    break;
                }
            }
        }

        if (isInvalid) {
            correctDecision = 'deny';
        } else {
            correctDecision = 'approve';
        }
    }
    
    // Detaining an innocent person is always wrong.
    if (decision === 'detain' && correctDecision !== 'detain') {
        return false;
    }
    
    return decision === correctDecision;
};

export const getFamilyStatusSummary = (status: FamilyStatus): { text: string, color: string } => {
    if (status.health === 'sick') {
        return { text: 'БОЛЕЗНЬ', color: 'text-red-500' };
    }
    if (status.health === 'poor') {
        return { text: 'ПЛОХО', color: 'text-red-500' };
    }
    if (!status.food && !status.heat) {
        return { text: 'ГОЛОД И ХОЛОД', color: 'text-yellow-400' };
    }
    if (!status.food) {
        return { text: 'ГОЛОД', color: 'text-yellow-400' };
    }
    if (!status.heat) {
        return { text: 'ХОЛОД', color: 'text-yellow-400' };
    }
    if (status.health === 'fair') {
         return { text: 'СЛАБОСТЬ', color: 'text-yellow-400' };
    }
    return { text: 'В ПОРЯДКЕ', color: 'text-green-400' };
};

export const getFamilyNarrative = (status: FamilyStatus): { text: string, color: string } => {
    if (status.health === 'sick') {
        return { text: 'Ваш ребёнок серьёзно болен. Без лекарств он не выживет.', color: 'text-red-500' };
    }
    if (status.health === 'poor') {
        return { text: 'Семья ослабла от постоянных лишений. Здоровье на исходе. Следующий шаг - болезнь.', color: 'text-red-500' };
    }
    let narrative = '';
    if (!status.food) narrative += 'Семья голодает. ';
    if (!status.heat) narrative += 'Дома холодно. ';
    
    if (status.health === 'fair') {
        narrative += 'Все чувствуют себя слабыми.';
        return { text: narrative.trim(), color: 'text-yellow-400' };
    }
    if(narrative !== '') {
        return {text: narrative.trim(), color: 'text-yellow-400'};
    }

    return { text: 'Дома всё спокойно. Семья в безопасности, сыта и в тепле.', color: 'text-green-400' };
}