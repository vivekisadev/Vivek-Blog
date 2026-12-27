"use client";
// beui.dev/components/motion/bookshelf

import {
  animate,
  type MotionValue,
  motion,
  type Transition,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { type BookSounds, createBookSounds } from "@/lib/book-sounds";
import { EASE_OUT, SPRING_MOUSE } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useHydratedReducedMotion } from "@/lib/hooks/use-hydrated";
import { useMessages } from "@/lib/i18n";
import { capturePointer, releasePointer, TOUCH_GESTURE_CLASS } from "@/lib/touch";
import { cn } from "@/lib/utils";

export const bookshelfMessages = {
  label: "Bookshelf",
  book: "{title}",
  bookWithAuthor: "{title} by {author}",
};

export type BookshelfMessages = typeof bookshelfMessages;

export type BookshelfBook = {
  id: string;
  title: string;
  author?: string;
  color: string;
  textColor?: string;
  coverImage?: string;
  thickness?: number;
};

export interface BookshelfProps {
  books: BookshelfBook[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  height?: number;
  coverRatio?: number;
  gap?: number;
  openGap?: number;
  tilt?: boolean;
  sound?: boolean;
  labels?: Partial<BookshelfMessages>;
  className?: string;
}

const PULL = { duration: 0.42, ease: EASE_OUT };
const TURN = { duration: 0.5, ease: EASE_OUT };
const LAG = 0.08;
const INSTANT = { duration: 0 };
const FADE = { duration: 0.2, ease: EASE_OUT };

const DEFAULT_THICKNESS = 40;
const PERSPECTIVE = 1600;
const PULL_DEPTH = 40;
const HOVER_LIFT = 8;
const HOVER_DEPTH = 10;
const HOVER_TIP = 5;
const MAX_TILT = 6;
const SIDE_SHADE = 0.5;
const DRAG_SLOP = 6;
const FLING = 0.22;
const RUBBER = 0.3;

function readableText(color: string) {
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (!hex) return "#ffffff";
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  const [r, g, b] = [0, 2, 4].map(
    (i) => Number.parseInt(full.slice(i, i + 2), 16) / 255,
  );
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? "#1c1917" : "#fafaf9";
}

type Layout = { slots: number[]; width: number };

function layoutShelf(
  books: BookshelfBook[],
  openIndex: number,
  cover: number,
  gap: number,
  openGap: number,
): Layout {
  const slots: number[] = [];
  let x = 0;
  books.forEach((book, i) => {
    const open = i === openIndex;
    if (i > 0) x += open || i - 1 === openIndex ? openGap : gap;
    slots.push(x);
    x += open ? cover : (book.thickness ?? DEFAULT_THICKNESS);
  });
  return { slots, width: x };
}

const FOCUS_RING =
  "group-has-[button:focus-visible]:outline-2 group-has-[button:focus-visible]:outline-offset-2 group-has-[button:focus-visible]:outline-ring";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function Bookshelf({
  books,
  value,
  defaultValue = null,
  onValueChange,
  height = 300,
  coverRatio = 0.68,
  gap = 3,
  openGap = 16,
  tilt = true,
  sound = false,
  labels,
  className,
}: BookshelfProps) {
  const t = useMessages("bookshelf", bookshelfMessages, labels);
  const reduce = useReducedMotion() ?? false;
  const canHover = useHoverCapable();

  const soundsRef = useRef<BookSounds | null>(null);
  const sounds = useCallback(() => {
    if (!sound) return null;
    soundsRef.current ??= createBookSounds();
    return soundsRef.current;
  }, [sound]);
  useEffect(
    () => () => {
      soundsRef.current?.dispose();
      soundsRef.current = null;
    },
    [],
  );

  const [uncontrolled, setUncontrolled] = useState<string | null>(defaultValue);
  const openId = value !== undefined ? value : uncontrolled;
  const openIndex = books.findIndex((b) => b.id === openId);

  const [closingId, setClosingId] = useState<string | null>(null);

  const setOpen = useCallback(
    (id: string | null) => {
      if (id === openId) return;
      setClosingId(openId);
      if (value === undefined) setUncontrolled(id);
      onValueChange?.(id);
      if (id === null) sounds()?.push();
      else sounds()?.pull();
    },
    [openId, value, onValueChange, sounds],
  );

  const cover = Math.round(height * coverRatio);
  const closed = layoutShelf(books, -1, cover, gap, openGap);
  const shelf = layoutShelf(books, openIndex, cover, gap, openGap);

  const frameRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    setFrameWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) =>
      setFrameWidth(entry.contentRect.width),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = frameWidth ? Math.min(1, frameWidth / closed.width) : 1;
  const visible = frameWidth ? frameWidth / fit : shelf.width;
  const canOverflow =
    frameWidth > 0 && closed.width + cover + 2 * openGap > visible;
  const overflowing = openIndex >= 0 && shelf.width > visible;

  let rowX = -shelf.width / 2;
  if (overflowing) {
    const center = shelf.slots[openIndex] + cover / 2;
    rowX = clamp(-center, visible / 2 - shelf.width, -visible / 2);
  }

  const pan = useMotionValue(0);
  const panMin = overflowing ? visible / 2 - shelf.width - rowX : 0;
  const panMax = overflowing ? -visible / 2 - rowX : 0;
  const panRange = useRef({ min: panMin, max: panMax, fit });
  panRange.current = { min: panMin, max: panMax, fit };

  useEffect(() => {
    void openId;
    if (pan.get() === 0) return;
    const controls = animate(pan, 0, reduce ? INSTANT : TURN);
    return () => controls.stop();
  }, [openId, pan, reduce]);

  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    pan: number;
    dragging: boolean;
    lastX: number;
    lastT: number;
    vx: number;
  } | null>(null);
  const swallowClick = useRef(false);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    sounds()?.prepare();
    if (!overflowing) return;
    pan.stop();
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      pan: pan.get(),
      dragging: false,
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.dragging) {
      if (Math.abs(dx) < DRAG_SLOP || Math.abs(dx) < Math.abs(e.clientY - d.y)) {
        return;
      }
      d.dragging = true;
      capturePointer(e.currentTarget, e.pointerId);
    }
    const { min, max, fit: scale } = panRange.current;
    const raw = d.pan + dx / scale;
    const over = raw > max ? raw - max : raw < min ? raw - min : 0;
    pan.set(raw - over + over * RUBBER);
    const now = performance.now();
    const dt = now - d.lastT;
    if (dt > 0) d.vx = ((e.clientX - d.lastX) / dt) * 1000;
    d.lastX = e.clientX;
    d.lastT = now;
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.dragging) return;
    releasePointer(e.currentTarget, e.pointerId);
    swallowClick.current = true;
    const { min, max, fit: scale } = panRange.current;
    const target = clamp(pan.get() + (d.vx * FLING) / scale, min, max);
    if (reduce) pan.set(target);
    else animate(pan, target, TURN);
  };

  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!overflowing || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    pan.stop();
    const { min, max, fit: scale } = panRange.current;
    pan.set(clamp(pan.get() - e.deltaX / scale, min, max));
  };

  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const index = buttonsRef.current.indexOf(e.target as HTMLButtonElement);
    if (index < 0) return;
    let next = index;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = index + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = books.length - 1;
    else if (e.key === "Escape" && openId !== null) {
      e.preventDefault();
      setOpen(null);
      return;
    } else return;
    e.preventDefault();
    next = clamp(next, 0, books.length - 1);
    buttonsRef.current[next]?.focus();
    if (openId !== null) setOpen(books[next].id);
  };

  const [hoverId, setHoverId] = useState<string | null>(null);
  const slide = reduce
    ? INSTANT
    : { ...TURN, delay: openIndex >= 0 ? LAG : 0 };

  return (
    <div
      ref={frameRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
      onClickCapture={(e) => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      className={cn(
        "relative w-full touch-pan-y [clip-path:inset(0)]",
        TOUCH_GESTURE_CLASS,
        canOverflow &&
          "[mask-image:linear-gradient(90deg,transparent,#000_28px,#000_calc(100%-28px),transparent)]",
        className,
      )}
      style={{ height: (height + 64) * fit }}
    >
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: 0,
          height,
          marginTop: -height / 2,
          transform: `scale(${fit})`,
        }}
      >
        <ul
          aria-label={t("label")}
          onKeyDown={onKeyDown}
          className="absolute top-0 left-0 m-0 w-0 list-none p-0"
          style={{
            height,
            perspective: PERSPECTIVE,
            perspectiveOrigin: "0 50%",
          }}
        >
          {books.map((book, i) => (
            <Book
              key={book.id}
              book={book}
              name={
                book.author
                  ? t("bookWithAuthor", { title: book.title, author: book.author })
                  : t("book", { title: book.title })
              }
              x={rowX + shelf.slots[i]}
              slide={slide}
              pan={pan}
              open={i === openIndex}
              closing={book.id === closingId}
              hovered={canHover && hoverId === book.id}
              tilt={tilt && canHover}
              reduce={reduce}
              height={height}
              cover={cover}
              buttonRef={(el) => {
                buttonsRef.current[i] = el;
              }}
              onToggle={() => setOpen(i === openIndex ? null : book.id)}
              onHover={(over) => {
                setHoverId((id) => (over ? book.id : id === book.id ? null : id));
                if (over && i !== openIndex) sounds()?.tap();
              }}
              onSettled={() =>
                setClosingId((id) => (id === book.id ? null : id))
              }
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

function Book({
  book,
  name,
  x,
  slide,
  pan,
  open,
  closing,
  hovered,
  tilt,
  reduce,
  height,
  cover,
  buttonRef,
  onToggle,
  onHover,
  onSettled,
}: {
  book: BookshelfBook;
  name: string;
  x: number;
  slide: Transition;
  pan: MotionValue<number>;
  open: boolean;
  closing: boolean;
  hovered: boolean;
  tilt: boolean;
  reduce: boolean;
  height: number;
  cover: number;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onToggle: () => void;
  onHover: (over: boolean) => void;
  onSettled: () => void;
}) {
  const hideShades = useHydratedReducedMotion();
  const thickness = book.thickness ?? DEFAULT_THICKNESS;
  const text = book.textColor ?? readableText(book.color);
  const turned = open && !reduce;
  const lifted = hovered && !open && !reduce;
  const turn = (cover - thickness) / 2;

  const angle = useMotionValue(turned ? -90 : 0);
  const coverShade = useTransform(angle, [-90, 0], [0, SIDE_SHADE]);
  const spineShade = useTransform(angle, [-90, 0], [SIDE_SHADE, 0]);

  const frontZ = useTransform(angle, (a) => (a < -45 ? 3 : 1));
  const backZ = useTransform(angle, (a) => (a < -45 ? 2 : 1));
  const zIndex = reduce ? (open ? 3 : 1) : open ? frontZ : closing ? backZ : 1;

  const tiltX = useSpring(0, SPRING_MOUSE);
  const tiltY = useSpring(0, SPRING_MOUSE);
  const canTilt = tilt && turned;
  useEffect(() => {
    if (canTilt) return;
    tiltX.set(0);
    tiltY.set(0);
  }, [canTilt, tiltX, tiltY]);

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canTilt || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    tiltY.set((px - 0.5) * 2 * MAX_TILT);
    tiltX.set((0.5 - py) * 2 * MAX_TILT);
  };

  return (
    <motion.li
      className="group absolute top-0 left-0 [transform-style:preserve-3d]"
      style={{ width: thickness, height, zIndex }}
      initial={false}
      animate={{ x }}
      transition={slide}
    >
      <motion.span
        className="absolute inset-0 block [transform-style:preserve-3d]"
        style={{ x: pan }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 block [transform-style:preserve-3d]"
        >
          <motion.span
            className="absolute top-0 left-0 block [transform-style:preserve-3d]"
            style={{
              width: thickness,
              height,
              transformOrigin: "50% 100% 0",
            }}
            initial={false}
            animate={{
              y: lifted ? -HOVER_LIFT : 0,
              z: turned ? PULL_DEPTH : lifted ? HOVER_DEPTH : 0,
              rotateX: lifted ? -HOVER_TIP : 0,
            }}
            transition={
              reduce ? INSTANT : { ...PULL, delay: closing && !open ? LAG : 0 }
            }
            onAnimationComplete={() => {
              if (closing && !open) onSettled();
            }}
          >
            <Shadow open={open} cover={cover} height={height} reduce={reduce} />
            <motion.span
              className="absolute top-0 left-0 block [transform-style:preserve-3d]"
              style={{
                width: thickness,
                height,
                rotateX: tiltX,
                rotateY: tiltY,
                transformOrigin: `${cover / 2}px 50% 0`,
              }}
            >
              <motion.span
                className="absolute top-0 left-0 block [transform-style:preserve-3d]"
                style={{
                  width: thickness,
                  height,
                  transformOrigin: `${thickness / 2}px 50% ${-cover / 2}px`,
                }}
                initial={false}
                animate={{
                  x: turned ? turn : 0,
                  z: turned ? turn : 0,
                  rotateY: turned ? -90 : 0,
                }}
                transition={reduce ? INSTANT : { ...TURN, delay: open ? LAG : 0 }}
                onUpdate={(latest) => {
                  const value = Number.parseFloat(String(latest.rotateY));
                  if (!Number.isNaN(value)) angle.set(value);
                }}
              >
                <Spine
                  book={book}
                  text={text}
                  thickness={thickness}
                  height={height}
                  hidden={open && reduce}
                  shade={hideShades ? null : spineShade}
                />
                <Cover
                  book={book}
                  text={text}
                  thickness={thickness}
                  width={cover}
                  height={height}
                  reduce={reduce}
                  open={open}
                  shade={hideShades ? null : coverShade}
                />
              </motion.span>
            </motion.span>
          </motion.span>
        </span>
        <button
          ref={buttonRef}
          type="button"
          aria-label={name}
          aria-pressed={open}
          onClick={onToggle}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") onHover(true);
          }}
          onPointerLeave={() => {
            onHover(false);
            tiltX.set(0);
            tiltY.set(0);
          }}
          onPointerMove={onPointerMove}
          className="absolute top-0 left-0 cursor-pointer border-0 bg-transparent p-0 outline-none"
          style={{ width: open ? cover : thickness, height }}
        />
      </motion.span>
    </motion.li>
  );
}

function Shadow({
  open,
  cover,
  height,
  reduce,
}: {
  open: boolean;
  cover: number;
  height: number;
  reduce: boolean;
}) {
  return (
    <motion.span
      className="pointer-events-none absolute left-0 block bg-[radial-gradient(closest-side,rgba(0,0,0,0.42),rgba(0,0,0,0))]"
      style={{ top: height - 12, width: cover, height: 28, z: -2 }}
      initial={false}
      animate={{ opacity: open ? 1 : 0, scaleX: open || reduce ? 1 : 0.6 }}
      transition={reduce ? FADE : PULL}
    />
  );
}

function Shade({ opacity }: { opacity: MotionValue<number> | null }) {
  if (!opacity) return null;
  return (
    <motion.span
      className="pointer-events-none absolute inset-0 bg-black"
      style={{ opacity }}
    />
  );
}

function Spine({
  book,
  text,
  thickness,
  height,
  hidden,
  shade,
}: {
  book: BookshelfBook;
  text: string;
  thickness: number;
  height: number;
  hidden: boolean;
  shade: MotionValue<number> | null;
}) {
  return (
    <motion.span
      className={cn(
        "absolute top-0 left-0 flex flex-col items-center overflow-hidden rounded-[2px] py-3 [backface-visibility:hidden]",
        FOCUS_RING,
      )}
      style={{ width: thickness, height, backgroundColor: book.color, color: text }}
      initial={false}
      animate={{ opacity: hidden ? 0 : 1 }}
      transition={FADE}
    >
      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.28),rgba(255,255,255,0.14)_28%,rgba(255,255,255,0)_55%,rgba(0,0,0,0.22))]" />
      <span className="pointer-events-none absolute inset-x-0 top-2 h-px bg-current opacity-30" />
      <span className="pointer-events-none absolute inset-x-0 bottom-2 h-px bg-current opacity-30" />
      {book.author ? (
        <span className="relative max-h-[30%] min-h-0 overflow-hidden text-ellipsis whitespace-nowrap font-sans text-[11px] uppercase tracking-[0.14em] opacity-75 [writing-mode:vertical-rl]">
          {book.author}
        </span>
      ) : null}
      <span className="relative mt-3 min-h-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-serif text-sm leading-none [writing-mode:vertical-rl]">
        {book.title}
      </span>
      <Shade opacity={shade} />
    </motion.span>
  );
}

function Cover({
  book,
  text,
  thickness,
  width,
  height,
  reduce,
  open,
  shade,
}: {
  book: BookshelfBook;
  text: string;
  thickness: number;
  width: number;
  height: number;
  reduce: boolean;
  open: boolean;
  shade: MotionValue<number> | null;
}) {
  const flat = useHydratedReducedMotion();
  return (
    <motion.span
      className={cn(
        "absolute top-0 left-0 flex flex-col justify-between overflow-hidden rounded-r-[3px] rounded-l-[2px] p-5 text-left [backface-visibility:hidden]",
        FOCUS_RING,
      )}
      style={{
        width,
        height,
        backgroundColor: book.color,
        color: text,
        transformOrigin: "0 50%",
        transform: flat ? "none" : `translateX(${thickness}px) rotateY(90deg)`,
      }}
      initial={false}
      animate={{ opacity: reduce && !open ? 0 : 1 }}
      transition={FADE}
    >
      {book.coverImage ? (
        <img
          src={book.coverImage}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <>
          <span className="relative line-clamp-4 font-serif text-xl leading-tight">
            {book.title}
          </span>
          {book.author ? (
            <span className="relative font-sans text-[11px] uppercase tracking-[0.14em] opacity-75">
              {book.author}
            </span>
          ) : null}
        </>
      )}
      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.35),rgba(255,255,255,0.1)_3%,rgba(0,0,0,0.12)_5%,rgba(0,0,0,0)_9%)]" />
      <Shade opacity={shade} />
    </motion.span>
  );
}
