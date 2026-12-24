import { useEffect, useRef, useState } from 'react';

interface VoiceNotePlayerProps {
  coverSrc?: string;
  /** Replace with your recorded welcome audio file when ready */
  audioSrc?: string;
  title?: string;
  subtitle?: string;
}

// Guarantee only one voice-note instance can play at a time across the page
let activeAudioInstance: HTMLAudioElement | null = null;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function VoiceNotePlayer({
  coverSrc = '/assets/audio.jpg',
  audioSrc = '/assets/voice-note.ogg',
  title = 'A little hello!',
  subtitle = 'A voice note from me ♡',
}: VoiceNotePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [missingAudio, setMissingAudio] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
        setMissingAudio(false);
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setIsEnded(true);
      if (activeAudioInstance === audio) {
        activeAudioInstance = null;
      }
    };

    const handlePause = () => {
      setIsPlaying(false);
      if (activeAudioInstance === audio) {
        activeAudioInstance = null;
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      setIsEnded(false);
    };

    const handleError = () => {
      setMissingAudio(true);
      setIsPlaying(false);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('error', handleError);
      if (activeAudioInstance === audio) {
        activeAudioInstance = null;
      }
    };
  }, [audioSrc]);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      return;
    }

    if (activeAudioInstance && activeAudioInstance !== audio) {
      activeAudioInstance.pause();
    }

    if (isEnded) {
      audio.currentTime = 0;
      setIsEnded(false);
    }

    try {
      activeAudioInstance = audio;
      await audio.play();
      setMissingAudio(false);
    } catch {
      if (activeAudioInstance === audio) {
        activeAudioInstance = null;
      }
      setMissingAudio(true);
      setIsPlaying(false);
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio || duration <= 0) return;
    const nextTime = Number(event.target.value);
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
    if (isEnded && nextTime < duration) {
      setIsEnded(false);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="voice-player" role="region" aria-label="Personal voice note player">
      <audio ref={audioRef} src={audioSrc} preload="metadata" />

      <img
        src={coverSrc}
        alt="Voice note cover"
        className="voice-player-cover"
      />

      <div className="voice-player-controls">
        <div className="voice-player-body">
          <div className="voice-player-text">
            <p className="voice-player-title">{title}</p>
            <p className="voice-player-subtitle">
              {missingAudio ? 'Audio file not added yet' : subtitle}
            </p>
          </div>

          <div className="voice-player-progress-wrap">
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={duration > 0 ? currentTime : 0}
              onChange={handleSeek}
              disabled={duration <= 0}
              className="voice-player-range"
              aria-label="Seek voice note"
              style={{
                background: `linear-gradient(90deg, var(--coral) ${progressPct}%, rgba(245, 235, 221, 0.2) ${progressPct}%)`,
              }}
            />
            <div className="voice-player-times">
              <span>{formatTime(currentTime)}</span>
              <span>{duration > 0 ? formatTime(duration) : '--:--'}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="voice-player-btn"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'Pause voice note' : isEnded ? 'Replay voice note' : 'Play voice note'}
          title={isPlaying ? 'Pause' : isEnded ? 'Replay' : 'Play'}
        >
          {isPlaying ? (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : isEnded ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 5.5v13l11-6.5L7 5.5Z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
