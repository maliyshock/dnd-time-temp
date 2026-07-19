import { Show, type JSX } from "solid-js";
import { store } from "../../../../state/appStore";
import { dialogStore } from "../../../../state/dialogStore";
import { NEW_EVENT_COLOR, NEW_EVENT_DUR_SEC } from "../../../../constants/event";
import { uid } from "../../../../utils/uid";
import type { TimeElement } from "../../../../state/types";
import { Modal } from "../../../ui/Modal";
import { EventForm, type EventFormState } from "./EventForm";

type EventDialogProps = {
  nowSec: () => number;
};

export function EventDialog(props: EventDialogProps): JSX.Element {
  const initState = (): EventFormState => {
    const { tracks } = store.activeWorld();
    const target = store.dialogEvent();
    const existing = target?.id === undefined ? undefined : store.activeWorld().events.find(candidate => candidate.id === target.id);

    const event: TimeElement = existing ?? {
      id: uid(),
      trackId: target?.trackId ?? tracks[0]?.id ?? "",
      startSec: target?.startSec ?? 0,
      title: "",
      description: "",
      durSec: NEW_EVENT_DUR_SEC,
      color: NEW_EVENT_COLOR,
    };

    return { event, tracks, timeFormat: store.settings.timeFormat, nowSec: props.nowSec() };
  };

  return (
    <Show when={dialogStore.active() === "event"} keyed>
      <Modal onClose={() => dialogStore.clear()}>
        <EventForm initState={initState()} />
      </Modal>
    </Show>
  );
}
