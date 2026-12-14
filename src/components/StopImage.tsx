import { destinationArt } from "../game/flightArt";
import { fitStop } from "../game/stopSprites";

/**
 * A stop's big picture in a `box`×`box` square (the arrival screen, the landing burn and its result): its PixelLab
 * still at the largest whole-number scale that fits, centred (prompt 227), or the drawn ball for stops without one.
 */
export function StopImage({ stop, box, className }: { stop: string; box: number; className?: string }) {
  const s = fitStop(stop, box);
  if (!s) return <img className={className} src={destinationArt(stop, 31)} alt="" width={box} height={box} />;
  return (
    <span className={className} style={{ display: "inline-grid", placeItems: "center", width: box, height: box }}>
      <img src={s.src} alt="" width={s.w} height={s.h} style={{ imageRendering: "pixelated" }} />
    </span>
  );
}
