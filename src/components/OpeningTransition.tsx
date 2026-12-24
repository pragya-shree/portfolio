import { useEffect, useRef, useState } from 'react';

interface OpeningTransitionProps {
  /** Path to the scroll-scrubbed animation video in public/ */
  videoSrc?: string;
  /** Path to the fallback character portrait image */
  fallbackImageSrc?: string;
  /** Id to scroll to when using the reduced-motion skip button */
  heroId?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Scroll-driven cinematic opening transition.
 *
 * Initial screen (0% scroll):
 * - Warm cream (#F5EBDD) full-screen stage with the illustrated character
 *   centered and closed-mouth.
 * - Upper-left handwritten greeting ("helloo Guyssss...!" +
 *   "welcome to papaya shree's zone") positioned beside the character.
 * - Minimal "PRAGYA SHREE" pill near the top of the character's head.
 * - Minimal "SCROLL TO ENTER" indicator at the lower center.
 *
 * As the visitor scrolls:
 * - Overlay text gently fades out.
 * - The HTML5 video's `currentTime` scrubs proportionally to scroll progress
 *   (never calling `play()`), expanding the mouth into the navy Hero section.
 * - Scrolling upward reverses everything smoothly.
 */
export function OpeningTransition({
  videoSrc = '/assets/clip.mp4',
  fallbackImageSrc = '/assets/pragya.png',
  heroId = 'hero',
}: OpeningTransitionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoWrapperRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const portalVeilRef = useRef<HTMLDivElement>(null);
  const navyBridgeRef = useRef<HTMLDivElement>(null);
  const greetingRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);

  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Detect prefers-reduced-motion cleanly
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Main scroll-to-video scrubbing loop (zero React state updates during scroll)
  useEffect(() => {
    if (prefersReducedMotion) return;

    const track = trackRef.current;
    const stage = stageRef.current;
    const videoWrapper = videoWrapperRef.current;
    const video = videoRef.current;
    const portalVeil = portalVeilRef.current;
    const navyBridge = navyBridgeRef.current;
    const greeting = greetingRef.current;
    const scrollCue = scrollCueRef.current;
    const progressFill = progressFillRef.current;

    if (!track || !stage || !videoWrapper) return;

    let duration =
      video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    let rafId = 0;
    let isTicking = false;
    let targetProgress = 0;
    let currentProgress = 0;
    let pendingTime: number | null = null;
    let destroyed = false;

    const computeScrollProgress = (): number => {
      const rect = track.getBoundingClientRect();
      const scrollable = track.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return 0;
      return clamp(-rect.top / scrollable, 0, 1);
    };

    const commitVideoSeek = (time: number) => {
      if (!video || videoFailed || duration <= 0) return;
      const clamped = clamp(time, 0, Math.max(0, duration - 0.04));

      if (Math.abs(video.currentTime - clamped) < 0.014) {
        return;
      }

      if (video.seeking) {
        pendingTime = clamped;
        return;
      }

      pendingTime = null;
      try {
        video.currentTime = clamped;
      } catch {
        // Ignore seek errors before full buffer availability
      }
    };

    const applyVisuals = (p: number) => {
      // Map 0..0.88 of scroll track to 0..100% of the video timeline
      const videoProgress = clamp(p / 0.88, 0, 1);

      if (duration > 0 && video && !videoFailed) {
        commitVideoSeek(videoProgress * duration);
      }

      // Subtle camera push-in once the mouth grows large (fills viewport seamlessly)
      const zoomFactor = 1 + smoothstep(0.45, 0.92, p) * 0.24;
      videoWrapper.style.transform = `scale(${zoomFactor.toFixed(4)})`;

      // Progress hairline
      if (progressFill) {
        progressFill.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      // Fade out intro overlays cleanly as scrolling begins
      const introFade = 1 - smoothstep(0.015, 0.14, p);
      if (greeting) {
        greeting.style.opacity = introFade.toFixed(3);
        greeting.style.transform = `translate3d(${((1 - introFade) * -18).toFixed(1)}px, ${((1 - introFade) * -10).toFixed(1)}px, 0)`;
      }
      if (scrollCue) {
        scrollCue.style.opacity = introFade.toFixed(3);
        scrollCue.style.transform = `translateX(-50%) translateY(${((1 - introFade) * 14).toFixed(1)}px)`;
      }

      // Stage background transitions from warm Cream (#F5EBDD) to deep Navy (#0B1629)
      const bgMix = smoothstep(0.45, 0.72, p);
      stage.style.backgroundColor = bgMix > 0.5 ? '#0b1629' : '#f5ebdd';

      // Portal vignette intensifies near the end of the mouth tunnel
      if (portalVeil) {
        portalVeil.style.opacity = smoothstep(0.62, 0.88, p).toFixed(3);
      }

      // Navy bridge seamlessly blends the final mouth tunnel frame into the Hero backdrop
      if (navyBridge) {
        navyBridge.style.opacity = smoothstep(0.76, 0.91, p).toFixed(3);
      }

      // Cross-fade the opening stage out as the visitor lands on the Hero section
      const stageFadeOut = 1 - smoothstep(0.86, 0.985, p);
      stage.style.opacity = stageFadeOut.toFixed(3);
      stage.style.pointerEvents = p >= 0.88 ? 'none' : 'auto';
      stage.style.visibility = p >= 0.995 ? 'hidden' : 'visible';
    };

    const tick = () => {
      if (destroyed) return;

      const delta = targetProgress - currentProgress;
      if (Math.abs(delta) < 0.0005) {
        currentProgress = targetProgress;
        applyVisuals(currentProgress);
        isTicking = false;
        return;
      }

      currentProgress += delta * 0.22;
      applyVisuals(currentProgress);
      rafId = window.requestAnimationFrame(tick);
    };

    const requestTick = () => {
      targetProgress = computeScrollProgress();
      if (!isTicking) {
        isTicking = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleLoadedMetadata = () => {
      if (!video) return;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        duration = video.duration;
      }
      try {
        video.pause();
        if (video.currentTime === 0) {
          video.currentTime = 0.001;
        }
      } catch {
        // Safe fallback
      }
      setVideoReady(true);
      requestTick();
    };

    const handleCanPlay = () => {
      setVideoReady(true);
    };

    const handleSeeked = () => {
      if (pendingTime !== null && video && !destroyed) {
        const next = pendingTime;
        pendingTime = null;
        if (Math.abs(video.currentTime - next) >= 0.014) {
          try {
            video.currentTime = next;
          } catch {
            // Ignore transient seek errors
          }
        }
      }
    };

    const handleVideoError = () => {
      setVideoFailed(true);
      setVideoReady(true);
    };

    if (video) {
      video.addEventListener('loadedmetadata', handleLoadedMetadata);
      video.addEventListener('canplay', handleCanPlay);
      video.addEventListener('seeked', handleSeeked);
      video.addEventListener('error', handleVideoError);

      if (video.readyState >= 1) {
        handleLoadedMetadata();
      }
    }

    // Hero landing gate state: ensures aggressive scrolling never skips past #hero
    let lastScrollY = window.scrollY;
    let isAnchoredAtHero = false;
    let hasPassedHero = false;
    let lastWheelTime = 0;
    let touchStartedAboveHero = false;
    let touchLastY = 0;
    const MOMENTUM_GAP_MS = 180;

    const getHeroSnapY = (): number => {
      const hero = document.getElementById(heroId);
      if (hero) {
        return Math.max(0, Math.round(hero.getBoundingClientRect().top + window.scrollY));
      }
      return Math.max(0, track.offsetHeight - window.innerHeight);
    };

    const clampToHero = (snapY: number) => {
      isAnchoredAtHero = true;
      window.scrollTo({ top: snapY, behavior: 'auto' });
      lastScrollY = snapY;
      targetProgress = 1;
      requestTick();
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // Never interfere with browser zoom
      const now = performance.now();
      const gap = now - lastWheelTime;
      lastWheelTime = now;

      const snapY = getHeroSnapY();
      const y = window.scrollY;

      // Leaving Hero upward: release anchor and reverse into opening animation
      if (e.deltaY < 0) {
        if (y <= snapY + 4) {
          isAnchoredAtHero = false;
        }
        return;
      }

      if (e.deltaY <= 0) return;

      // Already intentionally past the Hero — let normal scrolling run untouched
      if (hasPassedHero && y > snapY + 2) return;

      // If anchored at Hero:
      if (isAnchoredAtHero) {
        if (gap < MOMENTUM_GAP_MS) {
          // Still inside the same momentum burst — absorb remaining inertia
          e.preventDefault();
          if (Math.abs(y - snapY) > 1) {
            window.scrollTo({ top: snapY, behavior: 'auto' });
          }
          return;
        }
        // User paused and performed a fresh, deliberate downward gesture
        isAnchoredAtHero = false;
        hasPassedHero = true;
        return;
      }

      // Approaching or crossing the Hero boundary from above on a downward wheel tick
      if (y < snapY - 1 && y + e.deltaY >= snapY) {
        e.preventDefault();
        clampToHero(snapY);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const snapY = getHeroSnapY();
      touchLastY = e.touches[0].clientY;
      touchStartedAboveHero = window.scrollY < snapY - 4;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const currentTouchY = e.touches[0].clientY;
      const isSwipingDownPage = currentTouchY < touchLastY;
      touchLastY = currentTouchY;

      const snapY = getHeroSnapY();
      if (touchStartedAboveHero && isSwipingDownPage && window.scrollY >= snapY - 6) {
        e.preventDefault();
        clampToHero(snapY);
      }
    };

    const handleTouchEnd = () => {
      touchStartedAboveHero = false;
      // Next fresh swipe starting at Hero will be allowed past Hero
      if (isAnchoredAtHero) {
        isAnchoredAtHero = false;
        hasPassedHero = true;
      }
    };

    const handleScroll = () => {
      const snapY = getHeroSnapY();
      const y = window.scrollY;

      // Re-arm the Hero gate when the user scrolls back up into the opening animation
      if (y < snapY - 16) {
        hasPassedHero = false;
        isAnchoredAtHero = false;
      } else if (!hasPassedHero && !isAnchoredAtHero && lastScrollY < snapY - 8 && y > snapY + 4) {
        // Safety net for sudden scrollbar drags / programmatic momentum jumps
        lastWheelTime = performance.now();
        clampToHero(snapY);
        return;
      }

      lastScrollY = y;
      requestTick();
    };

    targetProgress = computeScrollProgress();
    currentProgress = targetProgress;
    applyVisuals(currentProgress);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('resize', requestTick);
      if (video) {
        video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        video.removeEventListener('canplay', handleCanPlay);
        video.removeEventListener('seeked', handleSeeked);
        video.removeEventListener('error', handleVideoError);
      }
    };
  }, [prefersReducedMotion, videoFailed, heroId]);

  if (prefersReducedMotion) {
    return (
      <section className="opening-reduced-motion" aria-label="Character introduction">
        <div className="opening-greeting opening-greeting--static">
          <p className="opening-greeting-main">helloo Guyssss...!</p>
          <p className="opening-greeting-sub">welcome to papaya shree&apos;s zone</p>
        </div>
        <img
          src={fallbackImageSrc}
          alt="Illustrated portrait of Pragya Shree"
          className="opening-reduced-img"
        />
        <button
          type="button"
          className="opening-reduced-btn"
          onClick={() => {
            document.getElementById(heroId)?.scrollIntoView({ behavior: 'auto' });
          }}
        >
          Enter
        </button>
      </section>
    );
  }

  return (
    <div className="opening-wrapper" aria-label="Scroll-driven character opening animation">
      <div ref={trackRef} className="opening-track">
        <div ref={stageRef} className="opening-stage">
          {/* Character video layer (scroll-scrubbed, never autoplays) */}
          <div ref={videoWrapperRef} className="opening-video-layer">
            {!videoFailed ? (
              <video
                ref={videoRef}
                className="opening-video"
                src={videoSrc}
                poster={fallbackImageSrc}
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                disableRemotePlayback
                aria-hidden="true"
              />
            ) : (
              <img
                src={fallbackImageSrc}
                alt="Illustrated portrait of Pragya Shree"
                className="opening-fallback-img"
              />
            )}
          </div>

          {/* Seamless portal transition layers */}
          <div ref={portalVeilRef} className="opening-portal-veil" aria-hidden="true" />
          <div ref={navyBridgeRef} className="opening-navy-bridge" aria-hidden="true" />

          {/* Upper-left thin signature greeting beside the character */}
          <div ref={greetingRef} className="opening-greeting">
            <p className="opening-greeting-main">helloo Guyssss...!</p>
            <p className="opening-greeting-sub">welcome to papaya shree&apos;s zone</p>
          </div>

          {/* Minimal scroll cue around the lower center */}
          <div ref={scrollCueRef} className="opening-scroll-cue" aria-hidden="true">
            <span className="opening-scroll-label">SCROLL TO ENTER</span>
            <div className="opening-scroll-line" />
          </div>

          {/* Subtle loading indicator while video buffers */}
          <div
            className={`opening-loading-hint ${!videoReady && !videoFailed ? 'is-visible' : ''}`}
            aria-hidden="true"
          >
            Loading animation…
          </div>

          {/* Hairline coral progress indicator */}
          <div className="opening-progress-rail" aria-hidden="true">
            <div ref={progressFillRef} className="opening-progress-fill" />
          </div>
        </div>
      </div>
    </div>
  );
}
