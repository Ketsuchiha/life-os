import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SOUNDSCAPE_CATALOG,
  SoundscapeEngine,
  type SoundscapeId,
} from '../utils/soundscapeEngine';

const PREFS_STORAGE_KEY = 'lifeos_focus_soundscapes_v1';

interface StoredSoundscapePrefs {
  activeIds: SoundscapeId[];
  masterVolume: number;
  channelLevels: Record<SoundscapeId, number>;
}

const DEFAULT_CHANNEL_LEVELS: Record<SoundscapeId, number> = {
  rain: 85,
  forest: 80,
  white: 65,
  study: 80,
  wind: 75,
  orbital: 70,
};

function readSoundscapePrefs(): StoredSoundscapePrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return {
        activeIds: [],
        masterVolume: 50,
        channelLevels: { ...DEFAULT_CHANNEL_LEVELS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredSoundscapePrefs>;
    const validIds = new Set(SOUNDSCAPE_CATALOG.map((s) => s.id));
    const activeIds = Array.isArray(parsed.activeIds)
      ? parsed.activeIds.filter((id): id is SoundscapeId => validIds.has(id))
      : [];
    const masterVolume =
      typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)
        ? Math.max(0, Math.min(100, Math.round(parsed.masterVolume)))
        : 50;
    const channelLevels: Record<SoundscapeId, number> = {
      ...DEFAULT_CHANNEL_LEVELS,
      ...(parsed.channelLevels ?? {}),
    };
    return { activeIds, masterVolume, channelLevels };
  } catch {
    return {
      activeIds: [],
      masterVolume: 50,
      channelLevels: { ...DEFAULT_CHANNEL_LEVELS },
    };
  }
}

export interface FocusSoundscapesController {
  activeIds: SoundscapeId[];
  isPlaying: boolean;
  masterVolume: number;
  channelLevels: Record<SoundscapeId, number>;
  toggleSound: (id: SoundscapeId) => void;
  setExclusiveSound: (id: SoundscapeId | 'off') => void;
  togglePlayback: () => void;
  setPlayback: (playing: boolean) => void;
  setMasterVolume: (volume: number) => void;
  setChannelLevel: (id: SoundscapeId, level: number) => void;
  clearAll: () => void;
}

export function useFocusSoundscapes(): FocusSoundscapesController {
  const initial = readSoundscapePrefs();
  const [activeIds, setActiveIds] = useState<SoundscapeId[]>(initial.activeIds);
  const [masterVolume, setMasterVolumeState] = useState<number>(initial.masterVolume);
  const [channelLevels, setChannelLevels] = useState<Record<SoundscapeId, number>>(
    initial.channelLevels
  );
  // Always start paused on initial load to respect browser audio autoplay rules
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const engineRef = useRef<SoundscapeEngine | null>(null);

  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new SoundscapeEngine();
    }
    return engineRef.current;
  }, []);

  // Persist user preferences (selected layers & volume) without auto-starting audio
  useEffect(() => {
    try {
      const payload: StoredSoundscapePrefs = {
        activeIds,
        masterVolume,
        channelLevels,
      };
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [activeIds, masterVolume, channelLevels]);

  // Clean up AudioContext on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const syncEngine = useCallback(
    (
      nextIds: SoundscapeId[],
      nextLevels: Record<SoundscapeId, number>,
      nextVolume: number,
      nextPlaying: boolean
    ) => {
      if (!nextPlaying || nextIds.length === 0) {
        engineRef.current?.stopAll();
        return;
      }
      getEngine().syncState(nextIds, nextLevels, nextVolume / 100, true);
    },
    [getEngine]
  );

  const toggleSound = useCallback(
    (id: SoundscapeId) => {
      const exists = activeIds.includes(id);
      const nextIds = exists ? activeIds.filter((item) => item !== id) : [...activeIds, id];
      const nextPlaying = nextIds.length > 0 ? (exists ? isPlaying : true) : false;
      setActiveIds(nextIds);
      setIsPlaying(nextPlaying);
      syncEngine(nextIds, channelLevels, masterVolume, nextPlaying);
    },
    [activeIds, channelLevels, isPlaying, masterVolume, syncEngine]
  );

  const setExclusiveSound = useCallback(
    (id: SoundscapeId | 'off') => {
      if (id === 'off') {
        setActiveIds([]);
        setIsPlaying(false);
        engineRef.current?.stopAll();
        return;
      }
      const nextIds: SoundscapeId[] = [id];
      setActiveIds(nextIds);
      setIsPlaying(true);
      syncEngine(nextIds, channelLevels, masterVolume, true);
    },
    [channelLevels, masterVolume, syncEngine]
  );

  const togglePlayback = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      engineRef.current?.stopAll();
      return;
    }
    const nextIds = activeIds.length > 0 ? activeIds : (['rain'] as SoundscapeId[]);
    if (activeIds.length === 0) {
      setActiveIds(nextIds);
    }
    setIsPlaying(true);
    syncEngine(nextIds, channelLevels, masterVolume, true);
  }, [activeIds, channelLevels, isPlaying, masterVolume, syncEngine]);

  const setPlayback = useCallback(
    (playing: boolean) => {
      if (!playing) {
        setIsPlaying(false);
        engineRef.current?.stopAll();
        return;
      }
      if (activeIds.length === 0) return;
      setIsPlaying(true);
      syncEngine(activeIds, channelLevels, masterVolume, true);
    },
    [activeIds, channelLevels, masterVolume, syncEngine]
  );

  const setMasterVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(nextVolume)));
      setMasterVolumeState(clamped);
      if (clamped === 0) {
        engineRef.current?.setMasterVolume(0);
      } else {
        engineRef.current?.setMasterVolume(clamped / 100);
      }
    },
    []
  );

  const setChannelLevel = useCallback((id: SoundscapeId, level: number) => {
    const clamped = Math.max(5, Math.min(100, Math.round(level)));
    setChannelLevels((prev) => ({ ...prev, [id]: clamped }));
    engineRef.current?.setChannelLevel(id, clamped / 100);
  }, []);

  const clearAll = useCallback(() => {
    setActiveIds([]);
    setIsPlaying(false);
    engineRef.current?.stopAll();
  }, []);

  return {
    activeIds,
    isPlaying,
    masterVolume,
    channelLevels,
    toggleSound,
    setExclusiveSound,
    togglePlayback,
    setPlayback,
    setMasterVolume,
    setChannelLevel,
    clearAll,
  };
}
