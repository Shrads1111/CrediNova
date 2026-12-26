import React, {
  useRef,
  useEffect,
  useCallback,
  useMemo,
  CSSProperties,
  ReactNode,
} from "react";
import "./GridMotion.css";

// ─── Types ────────────────────────────────────────────────────────────────────

export type GridMotionItem = string | ReactNode;

export interface GridMotionProps {
  /** Array of image URLs or JSX nodes distributed across rows cyclically. */
  items?: GridMotionItem[];
  /** Number of rows. Default: 4 */
  rows?: number;
  /** Tile width ÷ height ratio. Default: 1.33 */
  aspectRatio?: number;
  /** Gap in px between tiles and between rows. Default: 16 */
  gap?: number;
  /** Tile border-radius in px. Default: 14 */
  radius?: number;
  /** Rotation angle for the whole grid in degrees. Default: -12 */
  angle?: number;
  /** Extra per-row tilt in degrees. Default: 0 */
  tilt?: number;
  /** Base scroll speed in px/s. Default: 24 */
  speed?: number;
  /** "alternate" = adjacent rows scroll in opposite directions. Default: "alternate" */
  direction?: "normal" | "alternate";
  /** Mouse-parallax strength (0 = none, 1 = full). Default: 0.5 */
  parallax?: number;
  /** Spotlight overlay opacity (0–1). Default: 0.6 */
  spotlight?: number;
  /** Overall dim overlay opacity (0–1). Default: 0.35 */
  dim?: number;
  /** Edge-fade width as fraction of container width (0–1). Default: 0.5 */
  fade?: number;
  /** Apply grayscale to tile images. Default: false */
  grayscale?: boolean;
  /** Tile background color. Default: "transparent" */
  tileColor?: string;
  /** Text color for JSX tiles. Default: "#141413" */
  textColor?: string;
  /** CSS color for the spotlight radial gradient. Default: "rgba(255,255,255,0.15)" */
  spotlightColor?: string;
}

// ─── Internal mouse state (raw client coords + normalised -1…+1 values) ──────

interface MouseState {
  /** Normalised -1…+1 horizontal position relative to wrapper center */
  x: number;
  /** Normalised -1…+1 vertical position relative to wrapper center */
  y: number;
  /** Raw clientX (px), used by spotlight positioning */
  rawX: number;
  /** Raw clientY (px), used by spotlight positioning */
  rawY: number;
}

const DEFAULT_MOUSE: MouseState = { x: 0, y: 0, rawX: 0, rawY: 0 };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function distributeItems(
  items: GridMotionItem[],
  numRows: number,
  tilesPerRow: number,
): GridMotionItem[][] {
  if (items.length === 0) return Array.from({ length: numRows }, () => []);
  const rows: GridMotionItem[][] = Array.from({ length: numRows }, () => []);
  let idx = 0;
  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < tilesPerRow; c++) {
      rows[r].push(items[idx % items.length]);
      idx++;
    }
  }
  return rows;
}

function isImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:image") ||
    value.startsWith("blob:") ||
    /\.(jpg|jpeg|png|gif|webp|svg|avif)(\?|$)/i.test(value)
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

const TILES_PER_ROW = 12;

const GridMotion: React.FC<GridMotionProps> = ({
  items = [],
  rows = 4,
  aspectRatio = 1.33,
  gap = 16,
  radius = 14,
  angle = -12,
  tilt = 0,
  speed = 24,
  direction = "alternate",
  parallax = 0.5,
  spotlight = 0.6,
  dim = 0.35,
  fade = 0.5,
  grayscale = false,
  tileColor = "transparent",
  textColor = "#141413",
  spotlightColor = "rgba(255,255,255,0.15)",
}) => {
  const wrapperRef   = useRef<HTMLDivElement>(null);
  const rowRefs      = useRef<(HTMLDivElement | null)[]>([]);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const rafRef       = useRef<number>(0);
  const offsetsRef   = useRef<number[]>([]);
  const mouseRef     = useRef<MouseState>(DEFAULT_MOUSE);
  const reducedMotion = useRef(false);

  // ── Computed geometry ────────────────────────────────────────────────────

  const getTileDimensions = useCallback((): { tileH: number; tileW: number } => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return { tileH: 100, tileW: 133 };
    const totalGapH = gap * (rows - 1);
    const tileH = (wrapper.clientHeight - totalGapH) / rows;
    const tileW = tileH * aspectRatio;
    return { tileH, tileW };
  }, [gap, rows, aspectRatio]);

  const getRowWidth = useCallback((): number => {
    const { tileW } = getTileDimensions();
    return (tileW + gap) * TILES_PER_ROW;
  }, [getTileDimensions, gap]);

  const initOffsets = useCallback(() => {
    const rowWidth = getRowWidth();
    offsetsRef.current = Array.from(
      { length: rows },
      (_, i) => -(rowWidth / rows) * i,
    );
  }, [rows, getRowWidth]);

  const applyTileSizes = useCallback(() => {
    const { tileH, tileW } = getTileDimensions();
    rowRefs.current.forEach((row) => {
      if (!row) return;
      Array.from(row.children).forEach((child) => {
        const el = child as HTMLElement;
        el.style.width    = `${tileW}px`;
        el.style.height   = `${tileH}px`;
        el.style.minWidth = `${tileW}px`;
      });
    });
  }, [getTileDimensions]);

  // ── RAF animation loop ───────────────────────────────────────────────────

  useEffect(() => {
    reducedMotion.current =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    initOffsets();
    applyTileSizes();

    let lastTime: number | null = null;

    const tick = (timestamp: number) => {
      if (lastTime === null) lastTime = timestamp;
      const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
      lastTime = timestamp;

      if (!reducedMotion.current) {
        const rowWidth = getRowWidth();
        const { x: mx, y: my, rawX, rawY } = mouseRef.current;

        offsetsRef.current = offsetsRef.current.map((offset, i) => {
          const sign = direction === "alternate" ? (i % 2 === 0 ? -1 : 1) : -1;
          const baseSpeed      = speed * sign;
          const parallaxSpeed  = mx * parallax * speed * sign * 0.5;
          let next = offset + (baseSpeed + parallaxSpeed) * dt;

          const halfRow = rowWidth / 2;
          if (next < -halfRow) next += halfRow;
          if (next > halfRow)  next -= halfRow;

          return next;
        });

        // Apply row transforms
        rowRefs.current.forEach((row, i) => {
          if (!row) return;
          const pyOffset = my * parallax * 20 * (i % 2 === 0 ? 1 : -1);
          row.style.transform =
            `translateX(${offsetsRef.current[i]}px) translateY(${pyOffset}px)` +
            (tilt !== 0 ? ` rotate(${tilt}deg)` : "");
        });

        // Update spotlight position
        if (spotlightRef.current && spotlight > 0) {
          const wrapper = wrapperRef.current;
          if (wrapper) {
            const rect = wrapper.getBoundingClientRect();
            const px = ((rawX - rect.left) / rect.width)  * 100;
            const py = ((rawY - rect.top)  / rect.height) * 100;
            spotlightRef.current.style.background =
              `radial-gradient(circle at ${px}% ${py}%, ${spotlightColor} 0%, transparent 55%)`;
            spotlightRef.current.style.opacity = String(spotlight);
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [
    rows, speed, direction, parallax,
    spotlight, spotlightColor, tilt,
    initOffsets, applyTileSizes, getRowWidth,
  ]);

  // ── Pointer handlers ─────────────────────────────────────────────────────

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const rect = wrapper.getBoundingClientRect();
      mouseRef.current = {
        x:    ((e.clientX - rect.left) / rect.width  - 0.5) * 2,
        y:    ((e.clientY - rect.top)  / rect.height - 0.5) * 2,
        rawX: e.clientX,
        rawY: e.clientY,
      };
    },
    [],
  );

  const handleMouseLeave = useCallback(() => {
    mouseRef.current = { ...DEFAULT_MOUSE };
  }, []);

  // ── Resize handler ───────────────────────────────────────────────────────

  useEffect(() => {
    const onResize = () => {
      applyTileSizes();
      initOffsets();
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [applyTileSizes, initOffsets]);

  // ── Distribute items ─────────────────────────────────────────────────────

  const rowItems = useMemo(
    () => distributeItems(items, rows, TILES_PER_ROW),
    [items, rows],
  );

  // ── Derived styles ───────────────────────────────────────────────────────

  const fadePct  = Math.round(fade * 50);
  const fadeMask = `linear-gradient(to right, black 0%, transparent ${fadePct}%, transparent ${100 - fadePct}%, black 100%)`;

  const rotationScale = Math.abs(angle) > 0 ? 1.15 : 1;
  const gridStyle: CSSProperties = {
    gap:       `${gap}px`,
    transform: `rotate(${angle}deg) scale(${rotationScale})`,
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      ref={wrapperRef}
      className="grid-motion-wrapper"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-hidden="true"
      role="presentation"
    >
      {/* Dim overlay */}
      {dim > 0 && (
        <div className="grid-motion-dim" style={{ opacity: dim }} />
      )}

      {/* Scrolling rows */}
      <div className="grid-motion-rows" style={gridStyle}>
        {Array.from({ length: rows }, (_, rowIdx) => (
          <div
            key={rowIdx}
            ref={(el) => { rowRefs.current[rowIdx] = el; }}
            className="grid-motion-row"
            style={{ gap: `${gap}px` }}
          >
            {rowItems[rowIdx]?.map((item, tileIdx) => (
              <div
                key={tileIdx}
                className="grid-motion-tile"
                style={{ borderRadius: `${radius}px`, backgroundColor: tileColor }}
              >
                {isImageUrl(item) ? (
                  <img
                    src={item}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ filter: grayscale ? "grayscale(100%)" : "none" }}
                  />
                ) : (
                  <div
                    className="grid-motion-tile-content"
                    style={{ color: textColor }}
                  >
                    {item as ReactNode}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Spotlight */}
      {spotlight > 0 && (
        <div ref={spotlightRef} className="grid-motion-spotlight" style={{ opacity: 0 }} />
      )}

      {/* Edge fade */}
      {fade > 0 && (
        <div
          className="grid-motion-fade"
          style={{
            WebkitMaskImage: fadeMask,
            maskImage:        fadeMask,
          }}
        />
      )}
    </div>
  );
};

export default GridMotion;
