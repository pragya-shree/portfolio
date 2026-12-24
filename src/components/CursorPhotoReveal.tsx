import { useEffect, useRef } from 'react';

interface CursorPhotoRevealProps {
  /** Image revealed organically inside the flowing cursor trail */
  imageSrc?: string;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  baseWidth: number;
  phase: number;
}

/**
 * Prototype: Organic cursor-driven photo reveal layered strictly inside the Hero section.
 *
 * - Keeps the Hero pure #F5EBDD cream at rest (canvas is fully transparent).
 * - Tracks a smoothed leading head + trailing spline points with natural delay.
 * - Renders a closed, tapering, subtly undulating ribbon (no rigid line or dot stamps)
 *   and composites the photograph strictly inside the ribbon using `source-in`.
 * - Smoothly fades back to pure cream when the cursor stops or leaves the Hero.
 * - Respects `prefers-reduced-motion: reduce`.
 */
export function CursorPhotoReveal({
  imageSrc = '/assets/pragya.png',
}: CursorPhotoRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const host = canvas.closest('#hero') as HTMLElement | null;
    if (!host) return;

    // Respect reduced-motion preference
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let destroyed = false;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let time = 0;

    // Load photo to reveal
    const img = new Image();
    img.src = imageSrc;
    let imgReady = false;
    img.onload = () => {
      imgReady = true;
    };

    // Cached cover-draw rectangle for the loaded image
    let drawRect = { x: 0, y: 0, w: 0, h: 0 };
    const updateDrawRect = () => {
      if (!imgReady || img.naturalWidth === 0 || img.naturalHeight === 0) return;
      const canvasRatio = width / height;
      const imgRatio = img.naturalWidth / img.naturalHeight;

      if (imgRatio > canvasRatio) {
        drawRect.h = height;
        drawRect.w = height * imgRatio;
        drawRect.x = (width - drawRect.w) / 2;
        drawRect.y = 0;
      } else {
        drawRect.w = width;
        drawRect.h = width / imgRatio;
        drawRect.x = 0;
        // Keep face nicely framed near the upper-middle of the Hero
        drawRect.y = (height - drawRect.h) * 0.22;
      }
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateDrawRect();
    };

    resize();

    // Trail simulation state
    const pointer = { x: 0, y: 0, active: false, inside: false };
    const head = { x: 0, y: 0, initialized: false };
    const points: TrailPoint[] = [];
    const MAX_POINTS = 48;
    const BASE_MAX_AGE = 64; // ~1.05s at 60fps

    const spawnPoint = (x: number, y: number, speed: number) => {
      const clampedSpeed = Math.min(speed, 45);
      // Naturally varying width: fuller leading section, subtle organic swell
      const dynamicWidth = 42 + clampedSpeed * 1.15;

      points.push({
        x,
        y,
        age: 0,
        maxAge: BASE_MAX_AGE,
        baseWidth: Math.min(dynamicWidth, 96),
        phase: time * 2.1,
      });

      if (points.length > MAX_POINTS) {
        points.shift();
      }
    };

    /**
     * Build a smooth, closed ribbon path along the trail points using
     * perpendicular normals + sinusoidal organic edge modulation.
     */
    const traceRibbon = (scale: number, startIdx: number, endIdx: number) => {
      const count = endIdx - startIdx + 1;
      if (count < 2) return false;

      const leftX: number[] = [];
      const leftY: number[] = [];
      const rightX: number[] = [];
      const rightY: number[] = [];

      for (let i = startIdx; i <= endIdx; i++) {
        const curr = points[i];
        const prev = points[Math.max(startIdx, i - 1)];
        const next = points[Math.min(endIdx, i + 1)];

        let dx = next.x - prev.x;
        let dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;

        // Perpendicular normal
        const nx = -dy;
        const ny = dx;

        // Normalized position from tail (0) to head (1)
        const t = count > 1 ? (i - startIdx) / (count - 1) : 1;
        const life = Math.max(0, 1 - curr.age / curr.maxAge);

        // Rounded taper: disappears gently at the tail, fuller near the head
        const taper = Math.pow(t, 0.72) * Math.pow(Math.sin(Math.min(1, t * 1.04) * Math.PI * 0.5), 0.35);
        const headRound = i === endIdx ? 0.85 : 1;

        // Subtle organic undulation so edges never look like a rigid tube
        const organicWave =
          1 + Math.sin(curr.phase + i * 0.48 + time * 1.4) * 0.14;

        const halfW = curr.baseWidth * taper * headRound * life * organicWave * scale;

        leftX.push(curr.x + nx * halfW);
        leftY.push(curr.y + ny * halfW);
        rightX.push(curr.x - nx * halfW);
        rightY.push(curr.y - ny * halfW);
      }

      ctx.beginPath();
      ctx.moveTo(leftX[0], leftY[0]);

      // Smooth left boundary with quadratic midpoint curves
      for (let i = 1; i < leftX.length - 1; i++) {
        const mx = (leftX[i] + leftX[i + 1]) / 2;
        const my = (leftY[i] + leftY[i + 1]) / 2;
        ctx.quadraticCurveTo(leftX[i], leftY[i], mx, my);
      }
      ctx.lineTo(leftX[leftX.length - 1], leftY[leftY.length - 1]);

      // Smooth rounded cap at the leading head
      const headPt = points[endIdx];
      const lastPrev = points[Math.max(startIdx, endIdx - 1)];
      let hdx = headPt.x - lastPrev.x;
      let hdy = headPt.y - lastPrev.y;
      const hLen = Math.hypot(hdx, hdy) || 1;
      hdx /= hLen;
      hdy /= hLen;
      const headLife = Math.max(0, 1 - headPt.age / headPt.maxAge);
      const capPush = headPt.baseWidth * 0.78 * headLife * scale;
      ctx.quadraticCurveTo(
        headPt.x + hdx * capPush,
        headPt.y + hdy * capPush,
        rightX[rightX.length - 1],
        rightY[rightY.length - 1]
      );

      // Smooth right boundary back to the tail
      for (let i = rightX.length - 2; i > 0; i--) {
        const mx = (rightX[i] + rightX[i - 1]) / 2;
        const my = (rightY[i] + rightY[i - 1]) / 2;
        ctx.quadraticCurveTo(rightX[i], rightY[i], mx, my);
      }
      ctx.lineTo(rightX[0], rightY[0]);
      ctx.closePath();
      return true;
    };

    const render = () => {
      if (destroyed) return;
      time += 0.016;

      // Update smoothed leading head position
      if (pointer.inside && pointer.active) {
        if (!head.initialized) {
          head.x = pointer.x;
          head.y = pointer.y;
          head.initialized = true;
        }
        const prevX = head.x;
        const prevY = head.y;
        // Fluid spring-like follow
        head.x += (pointer.x - head.x) * 0.22;
        head.y += (pointer.y - head.y) * 0.22;

        const speed = Math.hypot(head.x - prevX, head.y - prevY);
        if (speed > 0.8) {
          spawnPoint(head.x, head.y, speed);
        }
      }

      // Age existing points so the tail and stopped trail dissolve smoothly
      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += 1;
        // Slight organic drift as the trail ages
        points[i].y -= 0.08;
        if (points[i].age >= points[i].maxAge) {
          points.splice(i, 1);
        }
      }

      // Clear canvas completely so flat #F5EBDD shows through when empty
      ctx.clearRect(0, 0, width, height);

      if (points.length >= 2 && imgReady) {
        updateDrawRect();

        // Draw layered soft organic mask (fast, no heavy ctx.filter blur)
        ctx.globalCompositeOperation = 'source-over';

        const lastIdx = points.length - 1;
        const headAlpha = Math.max(0, 1 - points[lastIdx].age / points[lastIdx].maxAge);
        const masterAlpha = Math.pow(headAlpha, 0.7);

        // Soft outer feather
        if (traceRibbon(1.22, 0, lastIdx)) {
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.22 * masterAlpha).toFixed(3)})`;
          ctx.fill();
        }
        // Mid transition layer
        if (traceRibbon(1.0, 0, lastIdx)) {
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.55 * masterAlpha).toFixed(3)})`;
          ctx.fill();
        }
        // Core clear reveal window
        if (traceRibbon(0.76, 0, lastIdx)) {
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.96 * masterAlpha).toFixed(3)})`;
          ctx.fill();
        }

        // Composite the photograph strictly inside the organic ribbon mask
        ctx.globalCompositeOperation = 'source-in';
        ctx.drawImage(img, drawRect.x, drawRect.y, drawRect.w, drawRect.h);
        ctx.globalCompositeOperation = 'source-over';
      }

      // Continue loop while active or fading out
      if (points.length > 0 || pointer.inside) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId && !destroyed) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.inside = true;
      pointer.active = true;
      ensureLoop();
    };

    const handlePointerEnter = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      head.x = pointer.x;
      head.y = pointer.y;
      head.initialized = true;
      pointer.inside = true;
      pointer.active = true;
      ensureLoop();
    };

    const stopAndClear = () => {
      pointer.inside = false;
      pointer.active = false;
      head.initialized = false;
      points.length = 0;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      ctx.clearRect(0, 0, width, height);
    };

    const handlePointerLeave = () => {
      // Immediately clear and stop animation loop when exiting Hero
      stopAndClear();
    };

    // Also halt and clear if Hero scrolls completely out of the viewport
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            stopAndClear();
          }
        }
      },
      { threshold: 0 }
    );
    observer.observe(host);

    host.addEventListener('pointermove', handlePointerMove, { passive: true });
    host.addEventListener('pointerenter', handlePointerEnter, { passive: true });
    host.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    host.addEventListener('pointercancel', handlePointerLeave, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      destroyed = true;
      observer.disconnect();
      stopAndClear();
      host.removeEventListener('pointermove', handlePointerMove);
      host.removeEventListener('pointerenter', handlePointerEnter);
      host.removeEventListener('pointerleave', handlePointerLeave);
      host.removeEventListener('pointercancel', handlePointerLeave);
      window.removeEventListener('resize', resize);
    };
  }, [imageSrc]);

  return <canvas ref={canvasRef} className="hero-reveal-canvas" aria-hidden="true" />;
}
