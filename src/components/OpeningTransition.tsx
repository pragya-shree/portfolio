import { useEffect, useRef, useState } from 'react';

interface OpeningTransitionProps {
  /** Path to the scroll-scrubbed animation video in public/ */
  videoSrc?: string;
  /** Path to the fallback character portrait image */
  fallbackImageSrc?: string;
  /** Id to scroll to when using the reduced-motion skip button */
  heroId?: string;
}

const VIDEO_FPS = 24;
const MAX_BITMAP_CACHE = 8;
const MAX_BLOB_CACHE = 260;
const CROSSFADE_DURATION_MS = 90;
const MAX_BLEND_TIME_GAP_S = 0.35;
const SEEK_WATCHDOG_MS = 450;

// RGB endpoints for smooth cream -> deep navy stage background interpolation
const CREAM_RGB: [number, number, number] = [245, 235, 221];
const NAVY_RGB: [number, number, number] = [11, 22, 41];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Strictly monotonic, C-infinity smooth scroll-to-video pacing curve.
 * Uses a cosine speed modulation so the expressive mouth-opening phase
 * (~3.5s–7.1s of the clip) receives ~40% more scroll travel with zero
 * kinks, flat spots, or abrupt acceleration/deceleration.
 */
function mapScrollToVideoProgress(p: number): number {
  const u = clamp(p / 0.9, 0, 1);
  const amplitude = 0.28;
  const twoPi = Math.PI * 2;
  const center = 0.52;
  const sinOffset = Math.sin(twoPi * -center);
  const f = (x: number) =>
    x - (amplitude / twoPi) * (Math.sin(twoPi * (x - center)) - sinOffset);
  return clamp(f(u) / f(1), 0, 1);
}

/**
 * Draws a frame source onto a 2D context replicating CSS `object-fit: cover`
 * with exact `object-position` coordinates so framing matches the original video.
 */
function drawCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  posX: number,
  posY: number
) {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) return;
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;

  let drawW = dstW;
  let drawH = dstH;
  if (srcRatio > dstRatio) {
    drawH = dstH;
    drawW = dstH * srcRatio;
  } else {
    drawW = dstW;
    drawH = dstW / srcRatio;
  }

  const dx = (dstW - drawW) * posX;
  const dy = (dstH - drawH) * posY;
  ctx.drawImage(source, dx, dy, drawW, drawH);
}

/**
 * Scroll-driven cinematic opening transition.
 *
 * Initial screen (0% scroll):
 * - Warm cream (#F5EBDD) full-screen stage with the illustrated character
 *   centered and closed-mouth.
 * - Upper-left handwritten greeting ("helloo Guyssss...!" +
 *   "welcome to papaya shree's zone") positioned beside the character.
 * - Minimal "SCROLL TO ENTER" indicator at the lower center.
 *
 * As the visitor scrolls:
 * - Overlay text gently fades out.
 * - A double-buffered canvas cross-fades decoded frames from the HTML5 video
 *   using frame-rate-independent exponential damping and a smooth C-infinity
 *   pacing curve, gradually expanding the mouth into the portal tunnel.
 * - Previously decoded frames are cached as lightweight JPEGs with a small
 *   GPU ImageBitmap LRU cache so scrolling back up reverses seamlessly even
 *   when the source MP4 has sparse keyframes.
 * - A soft cream exit dissolve blends the dark portal tunnel directly into
 *   the warm cream Hero section with zero seam or flash.
 */
export function OpeningTransition({
  videoSrc = '/assets/clip.mp4',
  fallbackImageSrc = '/assets/pragya.png',
  heroId = 'hero',
}: OpeningTransitionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoWrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const portalVeil = portalVeilRef.current;
    const navyBridge = navyBridgeRef.current;
    const greeting = greetingRef.current;
    const scrollCue = scrollCueRef.current;
    const progressFill = progressFillRef.current;

    if (!track || !stage || !videoWrapper) return;

    const ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }

    // Double-buffer offscreen canvases for optical cross-fading between frames
    const prevBuf = document.createElement('canvas');
    const prevCtx = prevBuf.getContext('2d', { alpha: false });
    const currBuf = document.createElement('canvas');
    const currCtx = currBuf.getContext('2d', { alpha: false });
    const captureBuf = document.createElement('canvas');
    const captureCtx = captureBuf.getContext('2d', { alpha: false });

    // Lightweight compressed frame cache for buttery-smooth reverse scrubbing
    const blobCache = new Map<number, Blob>();
    const bitmapCache = new Map<number, ImageBitmap>();
    const inFlightBitmapLoads = new Set<number>();
    let isCapturingBlob = false;

    let srcWidth = 0;
    let srcHeight = 0;
    let canvasWidth = 0;
    let canvasHeight = 0;
    let hasPaintedFirstFrame = false;
    let currFrameTime = -1;
    let currFrameIdx = -1;
    let hasPrevFrame = false;
    let blendStartTime = 0;
    let isBlending = false;
    let lastDesiredFrameIdx = -1;

    let duration =
      video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    let rafId = 0;
    let isTicking = false;
    let lastTickTime = performance.now();
    let targetProgress = 0;
    let currentProgress = 0;
    let pendingTime: number | null = null;
    let seekWatchdogId = 0;
    let destroyed = false;

    const getObjectPositionY = () => (window.innerWidth <= 640 ? 0.48 : 0.42);

    const resizeCanvas = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = stage.clientWidth || window.innerWidth;
      const cssH = stage.clientHeight || window.innerHeight;
      const nextW = Math.max(1, Math.round(cssW * dpr));
      const nextH = Math.max(1, Math.round(cssH * dpr));

      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
        canvasWidth = nextW;
        canvasHeight = nextH;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (hasPaintedFirstFrame) {
          paintComposition(performance.now());
        }
      }
    };

    const ensureBufferSize = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      if (srcWidth === w && srcHeight === h) return;
      srcWidth = w;
      srcHeight = h;
      prevBuf.width = w;
      prevBuf.height = h;
      currBuf.width = w;
      currBuf.height = h;
      captureBuf.width = w;
      captureBuf.height = h;
    };

    const paintComposition = (now: number) => {
      if (!ctx || !hasPaintedFirstFrame || canvasWidth <= 0 || canvasHeight <= 0) return;
      const posY = getObjectPositionY();

      if (isBlending && hasPrevFrame) {
        const elapsed = now - blendStartTime;
        const rawT = clamp(elapsed / CROSSFADE_DURATION_MS, 0, 1);
        // Smooth ease-out curve for seamless frame blending
        const alpha = rawT * rawT * (3 - 2 * rawT);

        ctx.globalAlpha = 1;
        drawCover(ctx, prevBuf, srcWidth, srcHeight, canvasWidth, canvasHeight, 0.5, posY);

        if (alpha > 0.001) {
          ctx.globalAlpha = alpha;
          drawCover(ctx, currBuf, srcWidth, srcHeight, canvasWidth, canvasHeight, 0.5, posY);
          ctx.globalAlpha = 1;
        }

        if (rawT >= 1) {
          isBlending = false;
        }
      } else {
        ctx.globalAlpha = 1;
        drawCover(ctx, currBuf, srcWidth, srcHeight, canvasWidth, canvasHeight, 0.5, posY);
      }
    };

    const putBitmapInCache = (frameIdx: number, bitmap: ImageBitmap) => {
      if (bitmapCache.has(frameIdx)) {
        const old = bitmapCache.get(frameIdx)!;
        if (old !== bitmap) old.close();
        bitmapCache.delete(frameIdx);
      }
      bitmapCache.set(frameIdx, bitmap);
      while (bitmapCache.size > MAX_BITMAP_CACHE) {
        const oldestKey = bitmapCache.keys().next().value;
        if (oldestKey === undefined) break;
        const evicted = bitmapCache.get(oldestKey);
        evicted?.close();
        bitmapCache.delete(oldestKey);
      }
    };

    const captureCurrentFrameToCache = (frameIdx: number) => {
      if (
        !captureCtx ||
        !hasPaintedFirstFrame ||
        isCapturingBlob ||
        blobCache.has(frameIdx) ||
        blobCache.size >= MAX_BLOB_CACHE ||
        srcWidth <= 0 ||
        srcHeight <= 0
      ) {
        return;
      }

      isCapturingBlob = true;
      captureCtx.drawImage(currBuf, 0, 0);
      captureBuf.toBlob(
        (blob) => {
          isCapturingBlob = false;
          if (!destroyed && blob && !blobCache.has(frameIdx)) {
            blobCache.set(frameIdx, blob);
          }
        },
        'image/jpeg',
        0.85
      );
    };

    const ensureTickRunning = () => {
      if (!isTicking && !destroyed) {
        isTicking = true;
        lastTickTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const presentFrame = (
      source: CanvasImageSource,
      w: number,
      h: number,
      frameTime: number,
      frameIdx: number,
      fromVideo: boolean
    ) => {
      if (!ctx || !currCtx || !prevCtx || destroyed) return;
      ensureBufferSize(w, h);

      const now = performance.now();
      const timeGap = currFrameTime >= 0 ? Math.abs(frameTime - currFrameTime) : Infinity;
      const shouldBlend = hasPaintedFirstFrame && timeGap > 0.008 && timeGap <= MAX_BLEND_TIME_GAP_S;

      if (shouldBlend) {
        // Snapshot the currently visible blended state so rapid consecutive frames never pop
        if (isBlending && hasPrevFrame) {
          const t = clamp((now - blendStartTime) / CROSSFADE_DURATION_MS, 0, 1);
          const alpha = t * t * (3 - 2 * t);
          prevCtx.globalAlpha = 1;
          prevCtx.drawImage(prevBuf, 0, 0);
          prevCtx.globalAlpha = alpha;
          prevCtx.drawImage(currBuf, 0, 0);
          prevCtx.globalAlpha = 1;
        } else {
          prevCtx.globalAlpha = 1;
          prevCtx.drawImage(currBuf, 0, 0);
        }
        hasPrevFrame = true;
        blendStartTime = now;
        isBlending = true;
      } else {
        isBlending = false;
      }

      currCtx.globalAlpha = 1;
      currCtx.drawImage(source, 0, 0, w, h);
      currFrameTime = frameTime;
      currFrameIdx = frameIdx;

      if (!hasPaintedFirstFrame) {
        hasPaintedFirstFrame = true;
        if (canvas) {
          canvas.style.opacity = '1';
        }
        if (video) {
          video.style.opacity = '0';
        }
      }

      paintComposition(now);

      if (fromVideo) {
        captureCurrentFrameToCache(frameIdx);
      }

      if (isBlending) {
        ensureTickRunning();
      }
    };

    const computeScrollProgress = (): number => {
      const rect = track.getBoundingClientRect();
      const scrollable = track.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return 0;
      return clamp(-rect.top / scrollable, 0, 1);
    };

    const clearSeekWatchdog = () => {
      if (seekWatchdogId) {
        window.clearTimeout(seekWatchdogId);
        seekWatchdogId = 0;
      }
    };

    const issueVideoSeek = (time: number) => {
      if (!video || videoFailed || duration <= 0) return;
      const maxTime = Math.max(0, duration - 0.04);
      const clamped = clamp(time, 0, maxTime);

      if (Math.abs(video.currentTime - clamped) < 0.008) {
        return;
      }

      if (video.seeking) {
        pendingTime = clamped;
        return;
      }

      pendingTime = null;
      clearSeekWatchdog();
      seekWatchdogId = window.setTimeout(() => {
        seekWatchdogId = 0;
        if (!destroyed && pendingTime !== null && !video.seeking) {
          const next = pendingTime;
          pendingTime = null;
          issueVideoSeek(next);
        }
      }, SEEK_WATCHDOG_MS);

      try {
        video.currentTime = clamped;
      } catch {
        // Ignore seek errors before full buffer availability
      }
    };

    const requestVideoFrameAt = (videoProgress: number) => {
      if (!video || videoFailed || duration <= 0) return;

      const maxFrame = Math.max(0, Math.floor((duration - 0.04) * VIDEO_FPS));
      const rawFrame = videoProgress * maxFrame;
      const targetIdx = clamp(Math.round(rawFrame), 0, maxFrame);
      // Slight +0.05 offset places seeks squarely inside frame `targetIdx`
      const targetTime = Math.min(duration - 0.04, (targetIdx + 0.05) / VIDEO_FPS);
      lastDesiredFrameIdx = targetIdx;

      if (targetIdx === currFrameIdx && hasPaintedFirstFrame) {
        return;
      }

      // 1. Fast path: already decoded in GPU LRU ImageBitmap cache (0ms!)
      if (ctx) {
        const cachedBitmap = bitmapCache.get(targetIdx);
        if (cachedBitmap) {
          // Refresh LRU position
          bitmapCache.delete(targetIdx);
          bitmapCache.set(targetIdx, cachedBitmap);
          presentFrame(
            cachedBitmap,
            cachedBitmap.width,
            cachedBitmap.height,
            targetTime,
            targetIdx,
            false
          );
          return;
        }

        // 2. Medium path: compressed JPEG Blob in memory (instant off-thread reverse scrub!)
        const cachedBlob = blobCache.get(targetIdx);
        if (cachedBlob && typeof createImageBitmap === 'function') {
          if (!inFlightBitmapLoads.has(targetIdx)) {
            inFlightBitmapLoads.add(targetIdx);
            createImageBitmap(cachedBlob)
              .then((bitmap) => {
                inFlightBitmapLoads.delete(targetIdx);
                if (destroyed) {
                  bitmap.close();
                  return;
                }
                putBitmapInCache(targetIdx, bitmap);
                // Only draw if the user is still targeting this frame
                if (lastDesiredFrameIdx === targetIdx && currFrameIdx !== targetIdx) {
                  presentFrame(bitmap, bitmap.width, bitmap.height, targetTime, targetIdx, false);
                }
              })
              .catch(() => {
                inFlightBitmapLoads.delete(targetIdx);
                blobCache.delete(targetIdx);
                if (!destroyed && lastDesiredFrameIdx === targetIdx) {
                  issueVideoSeek(targetTime);
                }
              });
          }
          return;
        }
      }

      // 3. Decoder path: seek the live HTML5 video element
      issueVideoSeek(targetTime);
    };

    const applyVisuals = (p: number, now: number) => {
      // Smooth C-infinity monotonic video pacing across 0..0.90 of the scroll track
      const videoProgress = mapScrollToVideoProgress(p);

      if (duration > 0 && video && !videoFailed) {
        requestVideoFrameAt(videoProgress);
      }

      // Re-composite if an optical frame cross-fade is actively playing
      if (isBlending) {
        paintComposition(now);
      }

      // Ultra-subtle continuous forward drift (max 6% — zero jarring zoom or acceleration)
      const driftPhase = smoothstep(0.16, 0.92, p);
      const easeSine = 0.5 - 0.5 * Math.cos(Math.PI * driftPhase);
      const zoomFactor = 1 + easeSine * 0.06;
      videoWrapper.style.transform = `translateZ(0) scale(${zoomFactor.toFixed(4)})`;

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

      // Smooth RGB background interpolation from warm Cream (#F5EBDD) to deep Navy (#0B1629)
      const bgMix = smoothstep(0.42, 0.76, p);
      const bgR = Math.round(lerp(CREAM_RGB[0], NAVY_RGB[0], bgMix));
      const bgG = Math.round(lerp(CREAM_RGB[1], NAVY_RGB[1], bgMix));
      const bgB = Math.round(lerp(CREAM_RGB[2], NAVY_RGB[2], bgMix));
      stage.style.backgroundColor = `rgb(${bgR}, ${bgG}, ${bgB})`;

      // Subtle radial portal vignette deepens the tunnel edges as you glide inside
      if (portalVeil) {
        const veilIn = smoothstep(0.58, 0.8, p);
        const veilOut = 1 - smoothstep(0.84, 0.94, p);
        portalVeil.style.opacity = (veilIn * veilOut * 0.65).toFixed(3);
      }

      // Warm cream exit dissolve smoothly bridges the dark portal into the Hero backdrop
      if (navyBridge) {
        navyBridge.style.opacity = smoothstep(0.76, 0.91, p).toFixed(3);
      }

      // Dissolve the cream stage smoothly into the matching cream Hero section
      // (both .opening-wrapper and .hero-section share #F5EBDD, so zero seam!)
      const stageFadeOut = 1 - smoothstep(0.91, 0.995, p);
      stage.style.opacity = stageFadeOut.toFixed(3);
      stage.style.pointerEvents = p >= 0.92 ? 'none' : 'auto';
      stage.style.visibility = p >= 0.996 ? 'hidden' : 'visible';
    };

    const tick = (now: number) => {
      if (destroyed) return;

      const dt = clamp((now - lastTickTime) / 1000, 0.001, 0.05);
      lastTickTime = now;

      const delta = targetProgress - currentProgress;
      const settled = Math.abs(delta) < 0.0004;

      if (settled) {
        currentProgress = targetProgress;
      } else {
        // Frame-rate-independent exponential damping (identical feel on 60/120/144Hz)
        const damping = 1 - Math.exp(-9.5 * dt);
        currentProgress += delta * damping;
      }

      applyVisuals(currentProgress, now);

      if (settled && !isBlending) {
        isTicking = false;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const requestTick = () => {
      targetProgress = computeScrollProgress();
      ensureTickRunning();
    };

    const handleLoadedMetadata = () => {
      if (!video) return;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        duration = video.duration;
      }
      try {
        video.pause();
        if (video.currentTime === 0) {
          video.currentTime = 0.002;
        }
      } catch {
        // Safe fallback
      }
      resizeCanvas();
      setVideoReady(true);
      requestTick();
    };

    const handleLoadedData = () => {
      if (!video || !ctx || video.videoWidth <= 0) return;
      resizeCanvas();
      if (!hasPaintedFirstFrame) {
        const frameIdx = clamp(Math.round(video.currentTime * VIDEO_FPS), 0, MAX_BLOB_CACHE);
        presentFrame(video, video.videoWidth, video.videoHeight, video.currentTime, frameIdx, true);
      }
      setVideoReady(true);
    };

    const handleCanPlay = () => {
      setVideoReady(true);
    };

    const handleSeeked = () => {
      clearSeekWatchdog();
      if (!video || destroyed) return;

      if (ctx && video.videoWidth > 0 && video.readyState >= 2) {
        const frameIdx = clamp(Math.round(video.currentTime * VIDEO_FPS), 0, MAX_BLOB_CACHE);
        presentFrame(video, video.videoWidth, video.videoHeight, video.currentTime, frameIdx, true);
      }

      if (pendingTime !== null) {
        const next = pendingTime;
        pendingTime = null;
        if (Math.abs(video.currentTime - next) >= 0.008) {
          issueVideoSeek(next);
        }
      }
    };

    const handleVideoError = () => {
      setVideoFailed(true);
      setVideoReady(true);
    };

    const handleResize = () => {
      resizeCanvas();
      requestTick();
    };

    if (video) {
      video.addEventListener('loadedmetadata', handleLoadedMetadata);
      video.addEventListener('loadeddata', handleLoadedData);
      video.addEventListener('canplay', handleCanPlay);
      video.addEventListener('seeked', handleSeeked);
      video.addEventListener('error', handleVideoError);

      if (video.readyState >= 1) {
        handleLoadedMetadata();
      }
      if (video.readyState >= 2) {
        handleLoadedData();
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
      ensureTickRunning();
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

    resizeCanvas();
    targetProgress = computeScrollProgress();
    currentProgress = targetProgress;
    applyVisuals(currentProgress, performance.now());

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      destroyed = true;
      clearSeekWatchdog();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('resize', handleResize);
      if (video) {
        video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        video.removeEventListener('loadeddata', handleLoadedData);
        video.removeEventListener('canplay', handleCanPlay);
        video.removeEventListener('seeked', handleSeeked);
        video.removeEventListener('error', handleVideoError);
      }
      bitmapCache.forEach((bitmap) => bitmap.close());
      bitmapCache.clear();
      blobCache.clear();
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
          {/* Character video layer (double-buffered canvas over live video decoder) */}
          <div ref={videoWrapperRef} className="opening-video-layer">
            {!videoFailed ? (
              <>
                <video
                  ref={videoRef}
                  className="opening-video"
                  src={videoSrc}
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  disableRemotePlayback
                  aria-hidden="true"
                />
                <canvas
                  ref={canvasRef}
                  className="opening-canvas"
                  aria-hidden="true"
                />
              </>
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
