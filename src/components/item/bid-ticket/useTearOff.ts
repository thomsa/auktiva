import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { animate, useReducedMotion } from "framer-motion";
import { createTornLine, ticketClipPath, type TornLine } from "./tear-geometry";
import {
  createCancelSignal,
  settleUnlessCancelled,
  type CancelSignal,
} from "./cancel-signal";

type Animation = ReturnType<typeof animate>;

export interface TornPieceRect {
  left: number;
  top: number;
  width: number;
  height: number;
  padX: number;
}

export interface TornPiece {
  key: number;
  line: TornLine;
  rect: TornPieceRect;
}

export interface TearOffRun {
  write: () => Promise<void>;
  restoreFocus: boolean;
}

export interface TearOff {
  bindShell: (element: HTMLDivElement | null) => void;
  bindStub: (element: HTMLDivElement | null) => void;
  stub: HTMLDivElement | null;
  bindField: (element: HTMLInputElement | null) => void;
  bindPiece: (element: HTMLDivElement | null) => void;
  focusField: () => void;
  torn: TornPiece | null;
  isRunning: boolean;
  holdKey: number | null;
  hold: () => number | null;
  release: (key?: number | null) => void;
  run: (bid: TearOffRun) => Promise<void>;
}

interface RunScope {
  isCurrent: () => boolean;
  signal: CancelSignal;
}

interface TearParts {
  shell: HTMLDivElement;
  ticket: HTMLElement;
  stub: HTMLDivElement;
}

const TEAR_LIFT_PX = 4;
const TIP_EASE = [0.3, 0.7, 0.4, 1] as const;
const FALL_EASE = [0.55, 0, 0.9, 0.4] as const;
const REGROW_EASE = [0.16, 1, 0.3, 1] as const;

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function pieceRect(ticket: HTMLElement, stub: HTMLElement): TornPieceRect {
  const ticketBox = ticket.getBoundingClientRect();
  const stubBox = stub.getBoundingClientRect();
  const top = stubBox.top - TEAR_LIFT_PX;
  return {
    left: ticketBox.left,
    top,
    width: ticketBox.width,
    height: ticketBox.bottom - top,
    padX: stubBox.left - ticketBox.left,
  };
}

function clearInlineMotion(parts: TearParts) {
  parts.ticket.style.clipPath = "";
  parts.stub.style.visibility = "";
  parts.stub.style.opacity = "";
  parts.stub.style.transform = "";
  parts.shell.style.transform = "";
}

function tearAwayAnimations(parts: TearParts, piece: HTMLDivElement | null) {
  const give = animate(
    parts.shell,
    { y: [0, 4, 0] },
    { duration: 0.42, ease: "easeOut" },
  );
  if (!piece) return [give];
  const fall = animate([
    [piece, { rotate: [0, 7], y: [0, 6] }, { duration: 0.22, ease: TIP_EASE }],
    [
      piece,
      { y: 280, x: -60, rotate: 26, opacity: 0 },
      { duration: 0.75, ease: FALL_EASE },
    ],
  ]);
  return [give, fall];
}

function tornEdgeClip(parts: TearParts, line: TornLine) {
  const cutY = parts.stub.offsetTop - TEAR_LIFT_PX;
  const openY = parts.ticket.offsetHeight;
  return (progress: number) =>
    ticketClipPath(line, cutY + (openY - cutY) * progress, 0);
}

function followTornEdge(parts: TearParts, line: TornLine): () => void {
  const observer = new ResizeObserver(() => {
    parts.ticket.style.clipPath = tornEdgeClip(parts, line)(0);
  });
  observer.observe(parts.ticket);
  return () => observer.disconnect();
}

function regrowAnimations(parts: TearParts, line: TornLine) {
  const clipAt = tornEdgeClip(parts, line);
  parts.ticket.style.clipPath = clipAt(0);
  return [
    animate(
      parts.stub,
      { opacity: [0, 1], y: [-14, 0] },
      { type: "spring", stiffness: 360, damping: 28 },
    ),
    animate(0, 1, {
      duration: 0.45,
      ease: REGROW_EASE,
      onUpdate: (progress) => {
        parts.ticket.style.clipPath = clipAt(progress);
      },
    }),
  ];
}

export function useTearOff(resetKey: string): TearOff {
  const reducedMotion = useReducedMotion();
  const [shell, setShell] = useState<HTMLDivElement | null>(null);
  const [stub, setStub] = useState<HTMLDivElement | null>(null);
  const fieldElement = useRef<HTMLInputElement | null>(null);
  const pieceElement = useRef<HTMLDivElement | null>(null);
  const [torn, setTorn] = useState<TornPiece | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [holdKey, setHoldKey] = useState<number | null>(null);
  const tokenRef = useRef(0);
  const holdCounterRef = useRef(0);
  const runningRef = useRef(false);
  const animationsRef = useRef<Animation[]>([]);
  const partsRef = useRef<TearParts | null>(null);
  const cancelRef = useRef<CancelSignal | null>(null);
  const unfollowRef = useRef<(() => void) | null>(null);

  const playAll = useCallback(
    async (animations: Animation[], scope: RunScope) => {
      animationsRef.current.push(...animations);
      await settleUnlessCancelled(
        animations.map((animation) => animation.then(() => {})),
        scope.signal,
      );
    },
    [],
  );

  const finishRun = useCallback(() => {
    animationsRef.current = [];
    partsRef.current = null;
    runningRef.current = false;
    setIsRunning(false);
  }, []);

  useEffect(() => {
    return () => {
      tokenRef.current += 1;
      animationsRef.current.forEach((animation) => animation.stop());
      cancelRef.current?.cancel();
      unfollowRef.current?.();
      const parts = partsRef.current;
      if (parts) {
        clearInlineMotion(parts);
        requestAnimationFrame(() => clearInlineMotion(parts));
      }
      finishRun();
      setTorn(null);
      setHoldKey(null);
    };
  }, [resetKey, finishRun]);

  const readParts = useCallback((): TearParts | null => {
    const ticket = shell?.querySelector<HTMLElement>(".ticket");
    return shell && ticket && stub ? { shell, ticket, stub } : null;
  }, [shell, stub]);

  const tearAway = useCallback(
    async (parts: TearParts, scope: RunScope) => {
      const line = createTornLine();
      const rect = pieceRect(parts.ticket, parts.stub);
      const cutY = rect.top - parts.ticket.getBoundingClientRect().top;
      parts.ticket.style.clipPath = ticketClipPath(line, cutY, 0);
      flushSync(() => setTorn({ key: tokenRef.current, line, rect }));
      parts.stub.style.visibility = "hidden";
      await playAll(tearAwayAnimations(parts, pieceElement.current), scope);
      if (scope.isCurrent()) setTorn(null);
      return line;
    },
    [playAll],
  );

  const regrow = useCallback(
    async (parts: TearParts, line: TornLine, scope: RunScope) => {
      await nextFrame();
      if (!scope.isCurrent()) return;
      parts.stub.style.visibility = "";
      await playAll(regrowAnimations(parts, line), scope);
      if (scope.isCurrent()) parts.ticket.style.clipPath = "";
    },
    [playAll],
  );

  const hold = useCallback(() => {
    if (reducedMotion) return null;
    const key = ++holdCounterRef.current;
    setHoldKey(key);
    return key;
  }, [reducedMotion]);

  const release = useCallback((key?: number | null) => {
    if (key === null) return;
    setHoldKey((current) =>
      key === undefined || current === key ? null : current,
    );
  }, []);

  const bindField = useCallback((element: HTMLInputElement | null) => {
    fieldElement.current = element;
  }, []);

  const bindPiece = useCallback((element: HTMLDivElement | null) => {
    pieceElement.current = element;
  }, []);

  const focusField = useCallback(() => {
    fieldElement.current?.focus({ preventScroll: true });
  }, []);

  const run = useCallback(
    async ({ write, restoreFocus }: TearOffRun) => {
      if (runningRef.current) return;
      runningRef.current = true;
      setIsRunning(true);
      const token = ++tokenRef.current;
      const isCurrent = () => token === tokenRef.current;
      const scope: RunScope = { isCurrent, signal: createCancelSignal() };
      cancelRef.current = scope.signal;
      const parts = reducedMotion ? null : readParts();
      partsRef.current = parts;
      try {
        const line = parts ? await tearAway(parts, scope) : null;
        if (!isCurrent()) return;
        const unfollow = parts && line ? followTornEdge(parts, line) : null;
        unfollowRef.current = unfollow;
        release();
        try {
          await write();
        } finally {
          unfollow?.();
          if (unfollowRef.current === unfollow) unfollowRef.current = null;
          if (parts && line && isCurrent()) await regrow(parts, line, scope);
        }
        if (isCurrent() && restoreFocus) focusField();
      } finally {
        if (isCurrent()) finishRun();
      }
    },
    [
      finishRun,
      focusField,
      readParts,
      reducedMotion,
      regrow,
      release,
      tearAway,
    ],
  );

  return {
    bindShell: setShell,
    bindStub: setStub,
    stub,
    bindField,
    bindPiece,
    focusField,
    torn,
    isRunning,
    holdKey,
    hold,
    release,
    run,
  };
}
