import type { Track } from "../../../state/types";

type DropTrackIdArgs = { row: number | null; tracks: Pick<Track, "id">[]; originTrackId: string };

export const dropTrackId = ({ row, tracks, originTrackId }: DropTrackIdArgs): string => {
  if (row === null) return originTrackId;

  return tracks[row]?.id ?? originTrackId;
};
