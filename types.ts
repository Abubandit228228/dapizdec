export interface Seal {
    url: string;
    isForged: boolean;
    // x, y, radius for click target
    discrepancyPoints?: { x: number; y: number; r: number }[]; 
}

export interface Fingerprint {
    url: string;
    isMismatch: boolean;
    discrepancyPoints?: { x: number; y: number; r: number }[];
}

export interface ContrabandItem {
    name: string;
    icon: string; // SVG data URL
}

export interface BaggageItem {
    item: ContrabandItem;
    isContraband: boolean;
}

export interface Passport {
  id: string;
  name: string;
  dob: string;
  nationality: string;
  issueDate: string;
  expiryDate: string;
  photoUrl: string;
  cityOfIssuance: string;
  seal?: Seal;
  fingerprint?: Fingerprint;
}

export interface EntryPermit {
  id: string;
  name: string;
  passportId: string;
  purpose: string;
  duration: number; // in days
  entryDate: string;
  seal?: Seal;
}

export interface IDCard {
    id: string;
    name: string;
    dob: string;
    address: string;
    nationality: string;
    fingerprint?: Fingerprint;
}

export interface MedicalPass {
    id: string;
    name: string;
    dob: string;
    vaccinationStatus: 'VALID' | 'EXPIRED';
    issueDate: string;
}

export type DocumentType = 'passport' | 'entryPermit' | 'idCard' | 'medicalPass';

export type Documents = {
    passport?: Passport;
    entryPermit?: EntryPermit;
    idCard?: IDCard;
    medicalPass?: MedicalPass;
}

export interface Traveler {
  id: string;
  name: string;
  dialogue: string;
  documents: Documents;
  reason: 'valid' | 'invalid' | 'story';
  discrepancies: string[];
  storyKey?: string;
  isWanted?: boolean;
  hasBaggage?: boolean;
  baggageContents?: BaggageItem[];
  hasContraband?: boolean;
}

export interface WantedCriminal {
    name: string;
    photoUrl: string;
    reason: string;
}

export interface FamilyStatus {
  health: 'good' | 'fair' | 'poor' | 'sick';
  food: boolean;
  heat: boolean;
}

export interface StoryFlags {
  [key: string]: number; // Use numbers to track counters, e.g., how many times resistance was helped
}

export interface GameState {
  phase: GamePhase;
  day: number;
  money: number;
  mistakes: number;
  familyStatus: FamilyStatus;
  travelersToday: Traveler[];
  currentTravelerIndex: number;
  storyFlags: StoryFlags;
  ending: EndingType | null;
  dailyRules: Rule[];
  dailyNarrative: string;
  wantedList: WantedCriminal[];
  dailyContraband: ContrabandItem[];
  activeMoralEvent: MoralEvent | null;
  seenMoralEvents: string[];
  saveDate?: string;
}

export type GamePhase = 'main_menu' | 'playing' | 'day_end' | 'game_over' | 'load_game' | 'settings_menu';

export type Decision = 'approve' | 'deny' | 'detain';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'endless';

export type Expenses = {
  rent: number;
  food: number;
  heat: number;
  medicine: number;
};

export type EndingType = 'ARRESTED' | 'FAMILY_SICK' | 'REGIME_LOYALIST' | 'REVOLUTION_SUCCESS' | 'SURVIVED';

export interface Ending {
    title: string;
    description: string;
}

export type DiscrepancyGenerator = (traveler: Traveler, today: Date, rules: Rule[]) => { traveler: Traveler, discrepancy: string } | null;


export interface Rule {
    id: string;
    text: string;
    // A function to check if a traveler violates this rule. Returns an error message if they do.
    check: (traveler: Traveler, today: Date) => string | null;
}

export interface DailyEvent {
    id: string;
    narrative: string;
    travelerCountModifier: number; // e.g., -3, 2
    rulesToAdd: Rule[];
    dialoguePool?: string[];
    minDay: number;
}

export interface MoralEventChoice {
    text: string;
    consequence: {
        money?: number;
        familyHealth?: 'improve' | 'worsen' | 'nochange';
        storyFlags?: { [key: string]: { operation: 'add' | 'set', value: number } };
        addRuleIds?: string[];
        narrative?: string;
    };
}

export interface MoralEvent {
    id: string;
    minDay: number;
    title: string;
    description: string;
    choices: MoralEventChoice[];
}


export interface SaveSlot {
    slot: number;
    day: number;
    money: number;
    difficulty: Difficulty;
    saveDate: string; // ISO string for the date
}