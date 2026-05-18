import { Audio } from 'expo-av';

const CHIME_SRC = require('../assets/chime.wav');
const CELEBRATE_SRC = require('../assets/celebrate.wav');
const POP_SRC = require('../assets/pop.wav');

export async function initAudio(): Promise<void> {
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
  } catch {}
}

// Creates a fresh sound instance each time so rapid taps never conflict
export async function playChime(volume = 1.0): Promise<void> {
  try {
    const { sound } = await Audio.Sound.createAsync(CHIME_SRC, { shouldPlay: true, volume });
    sound.setOnPlaybackStatusUpdate(status => {
      if (status.isLoaded && status.didJustFinish) sound.unloadAsync();
    });
  } catch {}
}

export async function playPop(): Promise<void> {
  try {
    const { sound } = await Audio.Sound.createAsync(POP_SRC, { shouldPlay: true });
    sound.setOnPlaybackStatusUpdate(status => {
      if (status.isLoaded && status.didJustFinish) sound.unloadAsync();
    });
  } catch {}
}

export async function playCelebration(): Promise<void> {
  try {
    const { sound } = await Audio.Sound.createAsync(CELEBRATE_SRC, { shouldPlay: true });
    sound.setOnPlaybackStatusUpdate(status => {
      if (status.isLoaded && status.didJustFinish) sound.unloadAsync();
    });
  } catch {}
}
