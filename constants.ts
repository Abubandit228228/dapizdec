import type { GameState, Expenses, EndingType, Ending, Difficulty, Rule, DailyEvent, MoralEvent } from './types';

export const MAX_DAY = 10;
export const BASE_TRAVELER_COUNT = 7;

export const DIFFICULTY_SETTINGS: Record<Difficulty, {
    INITIAL_MONEY: number;
    SALARY_PER_PERSON: number;
    FINE_PER_MISTAKE: number;
    DAILY_EXPENSES: Expenses;
    DETAIN_BONUS: number;
}> = {
    easy: {
        INITIAL_MONEY: 100,
        SALARY_PER_PERSON: 15,
        FINE_PER_MISTAKE: 5,
        DAILY_EXPENSES: { rent: 5, food: 5, heat: 5, medicine: 15 },
        DETAIN_BONUS: 25,
    },
    normal: {
        INITIAL_MONEY: 80,
        SALARY_PER_PERSON: 15,
        FINE_PER_MISTAKE: 10,
        DAILY_EXPENSES: { rent: 10, food: 5, heat: 10, medicine: 20 },
        DETAIN_BONUS: 20,
    },
    hard: {
        INITIAL_MONEY: 50,
        SALARY_PER_PERSON: 10,
        FINE_PER_MISTAKE: 10,
        DAILY_EXPENSES: { rent: 15, food: 10, heat: 15, medicine: 20 },
        DETAIN_BONUS: 15,
    },
    endless: {
        INITIAL_MONEY: 80,
        SALARY_PER_PERSON: 15,
        FINE_PER_MISTAKE: 10,
        DAILY_EXPENSES: { rent: 10, food: 10, heat: 10, medicine: 15 },
        DETAIN_BONUS: 20,
    },
};


export const INITIAL_GAME_STATE: (difficulty: Difficulty) => GameState = (difficulty) => {
    return {
        phase: 'playing',
        day: 1,
        money: DIFFICULTY_SETTINGS[difficulty].INITIAL_MONEY,
        mistakes: 0,
        familyStatus: {
            health: 'good',
            food: true,
            heat: true,
        },
        travelersToday: [],
        currentTravelerIndex: 0,
        storyFlags: {
            metResistance: 0,
            helpedResistance: 0,
            bribesTaken: 0,
            bribesReported: 0,
            corruptionPaid: 0,
        },
        ending: null,
        dailyRules: [],
        dailyNarrative: '',
        wantedList: [],
        dailyContraband: [],
        activeMoralEvent: null,
        seenMoralEvents: [],
    }
};

// --- DATA FOR RANDOM GENERATION --- 
export const NATIONS = [
  'Арстотцка', 'Обристан', 'Колекия', 'Импор', 'Республика', 'Антегрия', 'Вескария', 'Новиград', 'Глориан'
];

export const ARSTOTZKAN_FIRST_NAMES = [
  'Дмитрий', 'Иван', 'Сергей', 'Виктор', 'Михаил', 'Алексей',
  'Борис', 'Николай', 'Олег', 'Егор', 'Артём', 'Фёдор',
  'Павел', 'Степан', 'Лев', 'Андрей', 'Тимур', 'Григорий'
];

export const ARSTOTZKAN_LAST_NAMES = [
  'Волков', 'Петров', 'Попов', 'Орлов', 'Иванов', 'Белов',
  'Сидоров', 'Морозов', 'Кузнецов', 'Фёдоров', 'Лебедев', 'Новиков',
  'Смирнов', 'Михайлов', 'Соколов', 'Егоров', 'Семёнов', 'Жуков'
];

export const FOREIGN_FIRST_NAMES = [
  'Джон', 'Ханс', 'Анна', 'Мария', 'Лука', 'Софи',
  'Давид', 'Изабелла', 'Карлос', 'Айко', 'Фатима', 'Мухаммед',
  'Елена', 'Пьер', 'Амир', 'Зара', 'Рави', 'Ольга',
  'Матео', 'Лейла', 'Йохан', 'Чи', 'Юки', 'Свен'
];

export const FOREIGN_LAST_NAMES = [
  'Смит', 'Шмидт', 'России', 'Ким', 'Чен', 'Бейкер',
  'Дюбуа', 'Мартинес', 'Ковач', 'Петрович', 'Сингх', 'Танака',
  'Ибрагим', 'Новак', 'Эрнандес', 'Гарсия', 'Уильямс', 'Джонсон',
  'Мюллер', 'Иванова', 'Ли', 'Пак', 'Андерссон', 'Силва'
];

export const CITIES = [
  'Восточный Грештин', 'Парадизна', 'Славск', 'Орвеч', 'Нирск',
  'Крайград', 'Бринск', 'Дуброва', 'Зеленогорск', 'Форт Хельм',
  'Краснолесье', 'Штальбург', 'Люденхоф', 'Вестмар', 'Северск',
  'Тальберг', 'Фалкирк', 'Горный Уют', 'Эйзенвальд', 'Порт Виктория'
];

export const PURPOSES = [
  'Работа', 'Транзит', 'Туризм', 'Посещение семьи', 'Дипломатия',
  'Обучение', 'Лечение', 'Спорт', 'Научная конференция', 'Волонтёрство',
  'Командировка', 'Эвакуация', 'Культурный обмен', 'Проживание'
];

export const DIALOGUE_POOLS = {
  GENERAL: [
    "Бизнес.", "Просто проездом.", "Возвращаюсь домой.", "К семье.", "Спешу.", 
    "Документы в порядке.", "Ничего необычного.", "Мне нужно попасть на встречу.",
    "Я задержусь ненадолго.", "Пропустите, пожалуйста.", "Срочные дела.", 
    "Меня ждут.", "Я здесь ненадолго.", "Привёз посылку."
  ],
  WORK: [
    "Еду на стройку в Парадизну.", "У меня контракт с местным заводом.", 
    "Я инженер, пригласили на консультацию.", "Работаю по визе.",
    "Меня пригласили в научный центр.", "Я врач, меня ждут пациенты.",
    "Еду на переговоры.", "Я айтишник, контракт на год.", 
    "Новая должность в компании.", "Меня перевели из филиала."
  ],
  TOURISM: [
    "Хочу увидеть знаменитый монумент.", "Слышал, у вас красивые горы.", 
    "Просто посмотреть страну.", "Я здесь впервые.", "Хочу посетить музеи.",
    "Интересуюсь культурой.", "Фотографирую архитектуру.", "Люблю ваши города.",
    "Приехал на фестиваль.", "Давно хотел побывать здесь."
  ],
  FAMILY: [
    "Еду к сестре.", "Мама больна, нужно навестить.", 
    "Брат давно не видел детей.", "Семейная встреча.",
    "Папа отметил юбилей, я опоздал.", "Хочу забрать родителей.",
    "Семья здесь, я возвращаюсь.", "Приехал к жене.", "Везу подарки."
  ],
    SICK: ["Мне нужно к врачу в Орвеч.", "Везу лекарства для больного родственника.", "Пожалуйста, быстрее, я плохо себя чувствую."],
    TENSE: ["Какие-то проблемы, офицер?", "Я ничего не нарушал.", "Просто пропустите меня.", "Почему так долго?"]
};

export const CONTRABAND_ITEMS: { name: string }[] = [
    { name: 'Оружие' },
    { name: 'Наркотики' },
    { name: 'Контрафакт' },
    { name: 'Запрещенная литература' }
];

export const NORMAL_BAGGAGE_ITEMS: { name: string }[] = [
    { name: 'Одежда' },
    { name: 'Книга' },
    { name: 'Еда' },
    { name: 'Сувенир' },
    { name: 'Электроника' }
];

// --- DYNAMIC RULE SYSTEM ---
export const RULE_POOL: Rule[] = [
    {
        id: 'NO_OBRISTAN',
        text: 'Въезд гражданам Обристана временно запрещён.',
        check: (t) => t.documents.passport?.nationality === 'Obristan' ? 'Гражданам Обристана въезд запрещён.' : null,
    },
    {
        id: 'NO_KOLECHIA',
        text: 'Въезд гражданам Колечии временно запрещён.',
        check: (t) => t.documents.passport?.nationality === 'Kolechia' ? 'Гражданам Колечии въезд запрещён.' : null,
    },
     {
        id: 'REQUIRE_PERMIT_ALL',
        text: 'Все не-граждане Арстотцки должны иметь разрешение на въезд.',
        check: (t) => t.documents.passport?.nationality !== 'Arstotzka' && !t.documents.entryPermit ? 'Отсутствует разрешение на въезд.' : null,
    },
    {
        id: 'REQUIRE_ID_CARD',
        text: 'Все граждане Арстотцки должны предъявить удостоверение личности.',
        check: (t) => t.documents.passport?.nationality === 'Arstotzka' && !t.documents.idCard ? 'Отсутствует удостоверение личности.' : null
    },
    {
        id: 'NO_TOURISM',
        text: 'Въезд в туристических целях временно приостановлен.',
        check: (t) => t.documents.entryPermit?.purpose === 'Туризм' ? 'Туризм временно запрещён.' : null
    },
    {
        id: 'CHECK_PASSPORT_EXPIRY',
        text: 'Все паспорта должны быть действительны.',
        check: (t, today) => t.documents.passport && new Date(t.documents.passport.expiryDate) < today ? 'Срок действия паспорта истёк.' : null
    },
    {
        id: 'REQUIRE_MEDICAL_PASS',
        text: 'Все въезжающие должны предъявить действующий медицинский пропуск.',
        check: (t, today) => {
            if (!t.documents.medicalPass) return 'Отсутствует медицинский пропуск.';
            if (t.documents.medicalPass.vaccinationStatus === 'EXPIRED') return 'Срок действия вакцинации в мед. пропуске истёк.';
            return null;
        }
    },
    {
        id: 'ARSTOTZKA_ONLY',
        text: "Только гражданам Арстотцки разрешён въезд.",
        check: (t) => t.documents.passport?.nationality !== 'Arstotzka' ? 'Только гражданам Арстотцки разрешён въезд.' : null,
    },
    {
        id: 'ARSTOTZKA_OBRISTAN_ONLY',
        text: "Гражданам Арстотцки и Обристана разрешён въезд.",
        check: (t) => !['Arstotzka', 'Obristan'].includes(t.documents.passport?.nationality || '') ? 'Въезд разрешён только гражданам Арстотцки и Обристана.' : null,
    },
    {
        id: 'NO_REPUBLIA',
        text: 'Въезд гражданам Республии запрещён.',
        check: (t) => t.documents.passport?.nationality === 'Republia' ? 'Гражданам Республии въезд запрещён.' : null,
    },
    {
        id: 'NO_IMPOR',
        text: 'Въезд гражданам Импора запрещён из-за дипломатического инцидента.',
        check: (t) => t.documents.passport?.nationality === 'Impor' ? 'Гражданам Импора въезд запрещён.' : null,
    },
];

export const INITIAL_DAY_RULES: { [key: number]: Rule[] } = {
  1: [
    RULE_POOL.find(r => r.id === 'ARSTOTZKA_ONLY')!,
    RULE_POOL.find(r => r.id === 'CHECK_PASSPORT_EXPIRY')!,
  ],
  2: [
    RULE_POOL.find(r => r.id === 'ARSTOTZKA_OBRISTAN_ONLY')!,
    RULE_POOL.find(r => r.id === 'REQUIRE_PERMIT_ALL')!,
    RULE_POOL.find(r => r.id === 'CHECK_PASSPORT_EXPIRY')!,
  ],
};


export const DAILY_EVENTS_POOL: DailyEvent[] = [
    {
        id: 'VIRUS_OUTBREAK',
        minDay: 3,
        narrative: "В Колечии вспышка вируса. В целях безопасности поток на границе ограничен. Все въезжающие обязаны предоставить медицинский пропуск.",
        travelerCountModifier: -3,
        rulesToAdd: [RULE_POOL.find(r => r.id === 'REQUIRE_MEDICAL_PASS')!],
        dialoguePool: DIALOGUE_POOLS.SICK,
    },
    {
        id: 'TOURIST_FESTIVAL',
        minDay: 3,
        narrative: "В Парадизне открылся ежегодный туристический фестиваль. Ожидается большой наплыв посетителей. Будьте бдительны.",
        travelerCountModifier: 3,
        rulesToAdd: [],
        dialoguePool: DIALOGUE_POOLS.TOURISM,
    },
    {
        id: 'BORDER_TENSIONS',
        minDay: 4,
        narrative: "Пограничный конфликт с Республией. Дипломатические отношения разорваны. Въезд гражданам Республии категорически запрещён.",
        travelerCountModifier: -2,
        rulesToAdd: [RULE_POOL.find(r => r.id === 'NO_REPUBLIA')!],
        dialoguePool: DIALOGUE_POOLS.TENSE,
    },
    {
        id: 'ECONOMIC_BOOM',
        minDay: 2,
        narrative: "Началось строительство нового промышленного комплекса. Множество иностранных рабочих прибывает в страну. Проверяйте рабочие визы особенно тщательно.",
        travelerCountModifier: 2,
        rulesToAdd: [],
        dialoguePool: DIALOGUE_POOLS.WORK,
    }
];

export const MORAL_EVENTS_POOL: MoralEvent[] = [
    {
        id: 'BRIBE_OFFER',
        minDay: 3,
        title: "ПРЕДЛОЖЕНИЕ ВЗЯТКИ",
        description: "Путешественник явно нервничает. Протягивая вам документы, он незаметно подсовывает пачку денег. 'Небольшой подарок, чтобы ускорить процесс', - шепчет он. Его документы выглядят поддельными.",
        choices: [
            {
                text: "Взять деньги ($50) и пропустить",
                consequence: {
                    money: 50,
                    storyFlags: { bribesTaken: { operation: 'add', value: 1 } },
                    narrative: "Вы убираете деньги в карман. Еще один день, еще одна сделка с совестью."
                }
            },
            {
                text: "Отказаться и вернуть деньги",
                consequence: {
                    narrative: "Вы возвращаете деньги. Путешественник бледнеет, но ничего не говорит. Вы продолжаете проверку по правилам."
                }
            },
            {
                text: "Сообщить о взятке и задержать",
                consequence: {
                    money: 15,
                    storyFlags: { bribesReported: { operation: 'add', value: 1 } },
                    narrative: "Вы подаете сигнал охране. Справедливость восторжествовала, но ваш кошелек не стал толще."
                }
            }
        ]
    },
    {
        id: 'SICK_RELATIVE',
        minDay: 2,
        title: "БОЛЬНОЙ РОДСТВЕННИК",
        description: "Вам звонит жена. Вашей матери стало хуже, нужны дорогие импортные лекарства, которых нет в государственной аптеке. Это будет стоить вам $40.",
        choices: [
            {
                text: "Купить лекарства (-$40)",
                consequence: {
                    money: -40,
                    familyHealth: 'improve',
                    narrative: "Вы потратили значительную сумму, но здоровье матери важнее. Семья будет вам благодарна."
                }
            },
            {
                text: "Надеяться на лучшее",
                consequence: {
                    familyHealth: 'worsen',
                    narrative: "Вы не можете позволить себе такую трату. Остается только молиться, чтобы ей стало лучше без дорогих лекарств."
                }
            }
        ]
    },
    {
        id: 'DIPLOMATIC_INCIDENT',
        minDay: 4,
        title: "ДИПЛОМАТИЧЕСКИЙ ИНЦИДЕНТ",
        description: "Консул из Импора устроил скандал, требуя немедленного прохода для своего 'кузена', хотя у того явные проблемы с документами. Консул намекает, что отказ может создать 'ненужные трения' между нашими странами.",
        choices: [
            {
                text: "Пропустить, чтобы избежать инцидента",
                consequence: {
                    storyFlags: { avoidedIncident: { operation: 'add', value: 1 } },
                    narrative: "Вы пропускаете их. Консул удовлетворенно кивает. Сегодня вы дипломат, а не пограничник."
                }
            },
            {
                text: "Отказать, следуя протоколу",
                consequence: {
                    storyFlags: { followedProtocol: { operation: 'add', value: 1 } },
                    narrative: "Вы отказываете. Консул в ярости уходит, обещая доложить о вашем 'непрофессионализме'. На следующий день выходит новый указ.",
                    addRuleIds: ['NO_IMPOR']
                }
            }
        ]
    }
];


export const ENDINGS: Record<EndingType, Ending> = {
    ARRESTED: {
        title: "АРЕСТ",
        description: "Ваши многочисленные ошибки не остались незамеченными. Однажды вечером к вам постучалась тайная полиция. Больше вас никто не видел. Судьба вашей семьи неизвестна.",
    },
    FAMILY_SICK: {
        title: "СЕМЕЙНАЯ ТРАГЕДИЯ",
        description: "Вы следовали правилам, но не смогли обеспечить свою семью. Ваш ребёнок умер от болезни, так как вы не могли позволить себе лекарства. Груз ваших решений давит на вас.",
    },
    REGIME_LOYALIST: {
        title: "ВЕРНЫЙ СЛУГА",
        description: "Вы служили государству без лишних вопросов. Ваша преданность была вознаграждена повышением и комфортной жизнью. Вы спите спокойно, игнорируя крики тех, кого вы не пропустили.",
    },
    REVOLUTION_SUCCESS: {
        title: "НОВЫЙ РАССВЕТ",
        description: "Ваша тайная помощь сопротивлению оказалась решающей. Режим пал, и на его обломках выросло новое правительство. Вас чествуют как героя, но цена свободы была высока.",
    },
    SURVIVED: {
        title: "ПРОСТО ВЫЖИВАНИЕ",
        description: "Вы прошли по лезвию ножа и пережили смутные времена. Не герой и не злодей, вы просто выжили. Будущее туманно, но вы и ваша семья вместе. Пока что."
    }
}