// This module manages all audio playback for the game.
// It initializes Audio objects and provides simple functions to control them.

let isInitialized = false;
let isMuted = false;
let musicVolume = 1.0;
let sfxVolume = 1.0;

// Create audio elements once
const inGameMusic = new Audio();
const menuMusic = new Audio();
const approveSound = new Audio();
const denySound = new Audio();
const detainSound = new Audio();
const documentOpenSound = new Audio();
const sfxFoundSound = new Audio();
const sfxConveyorSound = new Audio();
const sfxScanningSound = new Audio();
const sfxContrabandFoundSound = new Audio();


// Function to initialize and set sources. This ensures that sources are set
// only when needed, and only once.
const initializeAudio = () => {
    if (isInitialized) return;

    // Helper to attach error handlers and set the source
    const setupAudio = (element: HTMLAudioElement, path: string, loop = false) => {
        element.src = path;
        element.loop = loop;
        element.onerror = () => {
            console.error(`Audio Error: Failed to load sound file at '${path}'. 
            Please ensure:
            1. A 'sounds' folder exists at the root of your project.
            2. It contains the file '${path.split('/').pop()}'.
            3. The server is configured to serve this folder.`);
        };
    };

    setupAudio(inGameMusic, 'sounds/music.mp3', true);
    setupAudio(menuMusic, 'sounds/menu_music.mp3', true);
    
    // Use an event listener for more reliable looping
    inGameMusic.addEventListener('ended', function() { this.currentTime = 0; this.play(); }, false);
    menuMusic.addEventListener('ended', function() { this.currentTime = 0; this.play(); }, false);

    setupAudio(approveSound, 'sounds/approve.mp3');
    setupAudio(denySound, 'sounds/deny.mp3');
    setupAudio(detainSound, 'sounds/detain.mp3');
    setupAudio(documentOpenSound, 'sounds/document_open.mp3');
    setupAudio(sfxFoundSound, 'sounds/sfx_found.mp3');
    setupAudio(sfxConveyorSound, 'sounds/sfx_conveyor.mp3', true);
    setupAudio(sfxScanningSound, 'sounds/sfx_scanning.mp3');
    setupAudio(sfxContrabandFoundSound, 'sounds/sfx_contraband_found.mp3');
    
    isInitialized = true;
};

// A central function to update the volume and mute status of all audio elements
const updateAllVolumes = () => {
    const finalMusicVolume = isMuted ? 0 : musicVolume;
    inGameMusic.volume = finalMusicVolume;
    menuMusic.volume = finalMusicVolume;

    const finalSfxVolume = isMuted ? 0 : sfxVolume;
    approveSound.volume = finalSfxVolume;
    denySound.volume = finalSfxVolume;
    detainSound.volume = finalSfxVolume;
    documentOpenSound.volume = finalSfxVolume;
    sfxFoundSound.volume = finalSfxVolume;
    sfxConveyorSound.volume = finalSfxVolume;
    sfxScanningSound.volume = finalSfxVolume;
    sfxContrabandFoundSound.volume = finalSfxVolume;
};

// --- EXPORTED FUNCTIONS ---

const playLoopedAudio = (audio: HTMLAudioElement) => {
    initializeAudio();
    audio.currentTime = 0;
    const promise = audio.play();
    if (promise !== undefined) {
        promise.catch(error => {
            if (error.name === "NotSupportedError") {
                 console.error(`Audio Error: Could not play '${audio.src}'. The format might not be supported or the file is corrupt.`);
            } else {
                 console.warn("Music autoplay was prevented. User interaction needed.", error);
            }
        });
    }
}

const stopLoopedAudio = (audio: HTMLAudioElement) => {
    audio.pause();
    audio.currentTime = 0;
}

export const playInGameMusic = () => playLoopedAudio(inGameMusic);
export const stopInGameMusic = () => stopLoopedAudio(inGameMusic);
export const playMenuMusic = () => playLoopedAudio(menuMusic);
export const stopMenuMusic = () => stopLoopedAudio(menuMusic);


const playSound = (sound: HTMLAudioElement) => {
    initializeAudio();
    sound.currentTime = 0;
    const promise = sound.play();
     if (promise !== undefined) {
        promise.catch(error => {
             if (error.name === "NotSupportedError") {
                 console.error(`Audio Error: Could not play '${sound.src}'. The format might not be supported, the file is corrupt, or the path is incorrect.`);
            } else {
                console.warn("Sound effect play was prevented.", error);
            }
        });
    }
};

export const playApprove = () => {
    playSound(approveSound);
};

export const playDeny = () => {
    playSound(denySound);
};

export const playDetain = () => {
    playSound(detainSound);
};

export const playDocumentOpen = () => {
    playSound(documentOpenSound);
};

export const playSfxFound = () => {
    playSound(sfxFoundSound);
};

export const playConveyor = () => {
    playSound(sfxConveyorSound);
};

export const stopConveyor = () => {
    sfxConveyorSound.pause();
    sfxConveyorSound.currentTime = 0;
};

export const playScanning = () => {
    playSound(sfxScanningSound);
};


export const playContrabandFound = () => {
    playSound(sfxContrabandFoundSound);
};

export const setMusicVolume = (volume: number) => {
    musicVolume = Math.max(0, Math.min(1, volume)); // Clamp volume between 0 and 1
    updateAllVolumes();
};

export const setSfxVolume = (volume: number) => {
    sfxVolume = Math.max(0, Math.min(1, volume)); // Clamp volume between 0 and 1
    updateAllVolumes();
};

export const setMuted = (muted: boolean) => {
    isMuted = muted;
    updateAllVolumes();
};