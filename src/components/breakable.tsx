import type { ReactNode } from "react";

/** A crew name that may wrap after its underscores ("quiet_walrus_22"), so a long one doesn't break mid-word. */
export function breakable(name: string): ReactNode {
  return name.split("_").flatMap((part, i) => (i ? ["_", <wbr key={i} />, part] : [part]));
}
