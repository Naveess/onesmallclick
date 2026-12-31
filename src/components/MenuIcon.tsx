import "./MenuIcon.css";

/** The sheet's icons, left to right (public/sprites/menu-icons-24.png, made with PixelLab, prompt 342). */
const ORDER = ["earth", "map", "rocket", "log", "trophy", "crew", "sound", "soundOff", "sun", "moon", "mail", "helmet", "ballot", "dish", "probe", "star"] as const;

export type MenuIconName = (typeof ORDER)[number];

/** A 24px colour pixel-art icon, for the header and the tab bar. Decoration only: the button carries the label. */
export function MenuIcon({ name }: { name: MenuIconName }) {
  return <span className="menu-icon" aria-hidden="true" style={{ backgroundPositionX: -24 * ORDER.indexOf(name) }} />;
}
