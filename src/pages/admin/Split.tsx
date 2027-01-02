import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";

// Prompt 396 (admin A, stage 3): a list with the picked one beside it, on Players and Flags. On a wide screen both are
// there and the picked one stays in view while the list scrolls. On a narrower one the picked one takes the list's
// place, and going back returns to where the list was.

/** The same width as in Frame.css. */
const WIDE = "(min-width: 1280px)";

export function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const m = window.matchMedia(WIDE);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

interface SplitProps {
  wide: boolean;
  /** Which one is shown, or null. */
  picked: string | null;
  list: ReactNode;
  /** The picked one, or what to say while there isn't one. */
  detail: ReactNode;
  /** What the picked one's region is called. */
  label: string;
  /** Cards after the list: a third column when there's room. */
  side?: ReactNode;
}

export function Split({ wide, picked, list, detail, label, side }: SplitProps) {
  const region = useRef<HTMLDivElement>(null);
  const was = useRef(0);
  const first = useRef(true);
  const listOut = !wide && picked !== null;
  useLayoutEffect(() => {
    if (wide || listOut) return;
    const keep = () => (was.current = window.scrollY);
    window.addEventListener("scroll", keep, { passive: true });
    return () => window.removeEventListener("scroll", keep);
  }, [wide, listOut]);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (wide) return;
    window.scrollTo(0, picked ? 0 : was.current);
    if (picked) region.current?.focus({ preventScroll: true });
  }, [picked]);
  // Another one picked beside the list: from its top.
  useLayoutEffect(() => {
    region.current?.scrollTo(0, 0);
  }, [picked]);

  return (
    <div className={side ? "adm__split adm__split--side" : "adm__split"}>
      {!listOut && <div className="adm__split-list">{list}</div>}
      {(wide || picked) && (
        <div className="adm__split-stay">
          <div className="adm__split-detail" ref={region} tabIndex={-1} role="region" aria-label={label}>
            {detail}
          </div>
        </div>
      )}
      {side && !listOut && <div className="adm__split-side">{side}</div>}
    </div>
  );
}

/** A part of a picked player's window: a heading and what's under it, without a window of its own. */
export function Part({ children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <section className="adm__part" {...rest}>
      {children}
    </section>
  );
}
