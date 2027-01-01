import "./MenuIcon.css";

/** The sheet's icons, left to right (public/sprites/menu-icons-24.png, made with PixelLab, prompt 342). */
const ORDER = ["earth", "map", "rocket", "log", "trophy", "crew", "sound", "soundOff", "sun", "moon", "mail", "helmet", "ballot", "dish", "probe", "star"] as const;

export type MenuIconName = (typeof ORDER)[number];

/** A colour pixel-art icon, for the header, the tab bar and the log (`big`: 48px). Decoration only: the text beside it says it. */
export function MenuIcon({ name, big = false }: { name: MenuIconName; big?: boolean }) {
  return (
    <span
      className={big ? "menu-icon menu-icon--big" : "menu-icon"}
      aria-hidden="true"
      style={{ backgroundPositionX: (big ? -48 : -24) * ORDER.indexOf(name) }}
    />
  );
}
