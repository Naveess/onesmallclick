/** The sheet's icons, left to right (public/sprites/share-icons-24.png, drawn by hand, prompts 358 and 369; each on its own in
 * design/sprites/share/). The apps keep their real colours, like the flags (agreed with Nav, prompt 359). */
const ORDER = ["wa", "x", "fb", "rd", "tg", "copy", "phone", "save", "more"] as const;

/** A pixel-art share icon at 48px (24 × 2). Decoration only: the button's text says it. */
export function ShareIcon({ name }: { name: (typeof ORDER)[number] }) {
  return <span className="share-icon" aria-hidden="true" style={{ backgroundPositionX: -48 * ORDER.indexOf(name) }} />;
}
