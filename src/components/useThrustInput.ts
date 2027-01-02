import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent, type PointerEvent } from "react";

// THRUST's input rules, shared by both buttons (ThrustButton and Liftoff's turbine), so they can never drift apart:
// one tap per press of a mouse, thumb or key; a held key is one tap (phase F2); Space works from anywhere on the page on
// desktop. What a press is worth, and the 15 a second that count, are the caller's (src/game/tapRate.ts).

interface ThrustInput {
  /** A real press: where the pointer was, or null for a key or assistive tech. */
  onPress: (at: { clientX: number; clientY: number } | null) => void;
  /** A key went down or up, so the button can look pressed. */
  onKey: (down: boolean) => void;
  /** Let the Space bar press THRUST from anywhere on the page (the wide layout). */
  spaceKey: boolean;
  /** Count a thumb the moment it lands. Otherwise touch counts on release, so a scroll that starts on THRUST doesn't. */
  touchDown?: boolean;
}

const isThrustKey = (e: ReactKeyboardEvent) => e.key === "Enter" || e.key === " " || e.code === "Space";

export function useThrustInput(input: ThrustInput) {
  const ref = useRef(input);
  ref.current = input;
  // True when a press already fired THRUST, so the click that follows doesn't count twice.
  const pressed = useRef(false);
  const keyDown = useRef(false);

  // Space presses THRUST anywhere on the page, unless you're typing or on another control.
  // (On the THRUST button itself, its own onKeyDown handles Space and Enter.)
  const { spaceKey } = input;
  useEffect(() => {
    if (!spaceKey) return;
    let down = false;
    const onDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, button, a, [contenteditable], dialog")) return;
      e.preventDefault(); // don't scroll the page
      down = true;
      ref.current.onPress(null);
      ref.current.onKey(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code !== "Space" || !down) return;
      down = false;
      ref.current.onKey(false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [spaceKey]);

  return {
    // A mouse fires THRUST the moment it goes down, not on release, so the "+km" appears straight away.
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      pressed.current = e.pointerType === "mouse" ? e.button === 0 : ref.current.touchDown === true;
      if (pressed.current) ref.current.onPress(e);
    },
    // Other clicks (touch on release, and detail 0 from assistive tech) still count, within the same limit.
    onClick: (e: MouseEvent<HTMLButtonElement>) => {
      if (e.detail !== 0 && pressed.current) {
        pressed.current = false;
        return;
      }
      ref.current.onPress(e.detail === 0 ? null : e);
    },
    // Phase F2: Enter and Space on the focused button are THRUST's own: one tap on the key going down, none on its
    // auto-repeat, and the next only after the key comes up. The browser's own click (Enter repeats ~30 a second) is
    // stopped by preventDefault.
    onKeyDown: (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (!isThrustKey(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat || keyDown.current) return;
      keyDown.current = true;
      ref.current.onPress(null);
      ref.current.onKey(true);
    },
    onKeyUp: (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (!isThrustKey(e)) return;
      e.preventDefault(); // Space would otherwise click on release
      keyDown.current = false;
      ref.current.onKey(false);
    },
    onBlur: () => {
      keyDown.current = false;
      ref.current.onKey(false);
    },
  };
}
