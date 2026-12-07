const STORAGE_KEY = 'mmg_audio_prefs_v2';

export const MUSIC_TRACKS = ['/audio/theme.mp3'] as const;

interface AudioPrefs {
  masterVolume: number; // 0..1
  musicVolume: number;  // 0..1
  sfxVolume: number;    // 0..1
  muted: boolean;
}

function clamp01(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;
}

function loadPrefs(): AudioPrefs {
  if (typeof localStorage === 'undefined') {
    return { masterVolume: 0.8, musicVolume: 0.55, sfxVolume: 0.75, muted: false };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { masterVolume: 0.8, musicVolume: 0.55, sfxVolume: 0.75, muted: false };
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      masterVolume: clamp01(parsed.masterVolume, 0.8),
      musicVolume: clamp01(parsed.musicVolume, 0.55),
      sfxVolume: clamp01(parsed.sfxVolume, 0.75),
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { masterVolume: 0.8, musicVolume: 0.55, sfxVolume: 0.75, muted: false };
  }
}

function savePrefs(prefs: AudioPrefs): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

class AudioManager {
  private bgm: HTMLAudioElement | null = null;
  private buttonSfx: HTMLAudioElement | null = null;
  private notifSfx: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private prefs: AudioPrefs = loadPrefs();
  private playing = false;
  private listeners = new Set<() => void>();

  private effectiveMusicVolume(): number {
    return this.prefs.muted ? 0 : this.prefs.masterVolume * this.prefs.musicVolume;
  }

  private effectiveSfxVolume(): number {
    return this.prefs.muted ? 0 : this.prefs.masterVolume * this.prefs.sfxVolume;
  }

  private ensureBgm(): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (!this.bgm) {
      this.bgm = new Audio(MUSIC_TRACKS[this.trackIndex]);
      this.bgm.loop = true;
      this.bgm.preload = 'metadata';
      this.bgm.volume = this.effectiveMusicVolume();
      this.bgm.addEventListener('play', () => {
        this.playing = true;
        this.emit();
      });
      this.bgm.addEventListener('pause', () => {
        this.playing = false;
        this.emit();
      });
    }
    return this.bgm;
  }

  private emit(): void {
    for (const cb of this.listeners) cb();
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  getState() {
    return {
      playing: this.playing,
      muted: this.prefs.muted,
      masterVolume: this.prefs.masterVolume,
      musicVolume: this.prefs.musicVolume,
      sfxVolume: this.prefs.sfxVolume,
      trackIndex: this.trackIndex,
      trackCount: MUSIC_TRACKS.length,
    };
  }

  async play(): Promise<void> {
    const el = this.ensureBgm();
    if (!el) return;
    el.volume = this.effectiveMusicVolume();
    try {
      await el.play();
    } catch {
      // Autoplay blocked until user gesture
    }
  }

  async playIfUnmuted(): Promise<void> {
    if (this.prefs.muted || this.effectiveMusicVolume() === 0) return;
    await this.play();
  }

  pause(): void {
    if (this.bgm) this.bgm.pause();
  }

  togglePlay(): void {
    if (this.playing) {
      this.pause();
    } else {
      void this.play();
    }
  }

  nextTrack(): void {
    this.trackIndex = (this.trackIndex + 1) % MUSIC_TRACKS.length;
    const el = this.ensureBgm();
    if (!el) return;
    const targetSrc = MUSIC_TRACKS[this.trackIndex];
    if (!el.src.endsWith(targetSrc)) {
      el.src = targetSrc;
    }
    el.currentTime = 0;
    void this.play();
    this.emit();
  }

  prevTrack(): void {
    const el = this.ensureBgm();
    if (!el) return;
    if (el.currentTime > 3 || MUSIC_TRACKS.length === 1) {
      el.currentTime = 0;
    } else {
      this.trackIndex = (this.trackIndex - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
      el.src = MUSIC_TRACKS[this.trackIndex];
      el.currentTime = 0;
    }
    void this.play();
    this.emit();
  }

  setMuted(muted: boolean): void {
    this.prefs = { ...this.prefs, muted };
    savePrefs(this.prefs);
    if (this.bgm) this.bgm.volume = this.effectiveMusicVolume();
    this.emit();
  }

  setMasterVolume(volume: number): void {
    this.prefs = { ...this.prefs, masterVolume: clamp01(volume, 0.8) };
    savePrefs(this.prefs);
    if (this.bgm) this.bgm.volume = this.effectiveMusicVolume();
    this.emit();
  }

  setMusicVolume(volume: number): void {
    this.prefs = { ...this.prefs, musicVolume: clamp01(volume, 0.55) };
    savePrefs(this.prefs);
    if (this.bgm) this.bgm.volume = this.effectiveMusicVolume();
    this.emit();
  }

  setSfxVolume(volume: number): void {
    this.prefs = { ...this.prefs, sfxVolume: clamp01(volume, 0.75) };
    savePrefs(this.prefs);
    this.emit();
  }

  private playSfx(url: string, cacheKey: 'buttonSfx' | 'notifSfx'): void {
    const vol = this.effectiveSfxVolume();
    if (vol <= 0 || typeof Audio === 'undefined') return;
    try {
      let el = this[cacheKey];
      if (!el) {
        el = new Audio(url);
        el.preload = 'auto';
        this[cacheKey] = el;
      }
      el.volume = vol;
      el.currentTime = 0;
      void el.play().catch(() => {});
    } catch {
      // Ignore playback errors
    }
  }

  playButton(): void {
    this.playSfx('/audio/button.mp3', 'buttonSfx');
  }

  playNotification(): void {
    this.playSfx('/audio/notification.mp3', 'notifSfx');
  }
}

export const audioManager = new AudioManager();
