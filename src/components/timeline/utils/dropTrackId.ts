import type { Track } from "../../../state/types";

export const dropTrackId = (row: number | null, tracks: Pick<Track, "id">[], originTrackId: string): string => {
  if (row === null) return originTrackId;

  return tracks[row]?.id ?? originTrackId;
};
