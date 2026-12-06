// Phase Q1b-1: where the crew chats. The link and name are in content/community.json.
import community from "../content/community.json";

export const DISCORD_INVITE: string = community.discordInvite;
export const DISCORD_NAME: string = community.discordName;

/** Phase O1: every account the game has (content/community.json `links`), Discord first. Shown as text links. */
export interface SocialLink {
  id: string;
  name: string;
  url: string;
}
export const SOCIAL_LINKS: SocialLink[] = community.links;
