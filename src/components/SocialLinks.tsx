// Phase O1: the game's accounts as plain text links (no brand logos), each in a new tab. `skip` leaves one out
// (the footer shows Discord on its own, as before).
import { SOCIAL_LINKS } from "../../shared/community";

export function SocialLinks({ skip, className }: { skip?: string; className?: string }) {
  return (
    <>
      {SOCIAL_LINKS.filter((l) => l.id !== skip).map((l) => (
        <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className={className}>
          {l.name}
        </a>
      ))}
    </>
  );
}
