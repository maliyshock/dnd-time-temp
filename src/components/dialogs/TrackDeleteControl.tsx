import { createSignal, Show, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { Button } from "../ui/Button";
import { TrashIcon } from "../ui/icon/glyphs/trash";
import { pluralize } from "../../utils/pluralize";

type TrackDeleteControlProps = {
  id: string;
  eventCount: number;
  /** Returns false when the store refused (last track) — dialog stays open. */
  onDelete: (id: string) => boolean;
  onClose: () => void;
};

export function TrackDeleteControl(props: TrackDeleteControlProps): JSX.Element {
  const [confirming, setConfirming] = createSignal(false);

  return (
    <Show
      when={confirming()}
      fallback={
        <Button kind="danger" small onClick={() => setConfirming(true)}>
          <TrashIcon color={FP.coralInk} size="small" /> Delete
        </Button>
      }
    >
      <Button
        kind="danger"
        small
        onClick={() => {
          if (props.onDelete(props.id)) props.onClose();
          else setConfirming(false);
        }}
      >
        {props.eventCount > 0 ? `Delete + ${pluralize(props.eventCount, "event")}?` : "Delete?"}
      </Button>
      <Button kind="ghost" small onClick={() => setConfirming(false)}>
        Keep
      </Button>
    </Show>
  );
}
