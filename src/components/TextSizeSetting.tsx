import { setTextSize, TEXT_SIZES, useTextSize } from "../game/textSize";
import "./TextSizeSetting.css";

/** V1, decision 61: Normal | Large | Larger, on the profile. Each button shows its own size. */
export function TextSizeSetting() {
  const current = useTextSize();
  return (
    <div className="text-size" role="group" aria-label="Text size">
      {TEXT_SIZES.map(({ size, label }) => (
        <button
          key={size}
          type="button"
          className={`text-size__btn text-size__btn--${size}${size === current ? " text-size__btn--on" : ""}`}
          aria-pressed={size === current}
          onClick={() => setTextSize(size)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
