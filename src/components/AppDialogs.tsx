import { createMemo, Show, type JSX } from "solid-js";
import { secOf } from "../state/store";
import { store } from "../state/appStore";
import { dialogStore } from "../state/dialogStore";
import { uid } from "../utils/uid";
import type { Clock } from "../state/clock";
import type { Track } from "../state/types";
import { EventDialog } from "./timeline/components/event-dialog/EventDialog";
import { DateTimeDialog } from "./dialogs/DateTimeDialog";
import { WorldsDialog } from "./dialogs/WorldsDialog";
import { SettingsDrawer } from "./dialogs/SettingsDrawer";
import { TrackDialog } from "./dialogs/TrackDialog";

type TrackDraft = { mode: "create" | "edit"; initial: Track };

type AppDialogsProps = {
  clock: Pick<Clock, "nowMs">;
  nowSec: () => number;
  setCookieVisible: (visible: boolean) => void;
};

export function AppDialogs(props: AppDialogsProps): JSX.Element {
  const close = () => dialogStore.clear();

  const trackDraft = createMemo<TrackDraft | null>(() => {
    if (dialogStore.active() !== "track") return null;

    const editId = store.editingTrackId();

    if (editId !== null) {
      const found = store.activeWorld().tracks.find(candidate => candidate.id === editId);

      return found === undefined ? null : { mode: "edit", initial: { ...found } };
    }

    return { mode: "create", initial: { id: uid(), name: "", icon: null } };
  });

  return (
    <>
      <EventDialog nowSec={props.nowSec} />

      <Show when={dialogStore.active() === "dateTime"}>
        <DateTimeDialog
          valueSec={props.nowSec()}
          timeFormat={store.settings.timeFormat}
          onApply={sec => {
            store.setTime(sec);
            close();
          }}
          onClose={close}
        />
      </Show>

      <Show when={dialogStore.active() === "worlds"}>
        <WorldsDialog
          worlds={() => store.worlds()}
          activeId={() => store.activeWorld().id}
          liveSecOf={world => secOf(world, props.clock.nowMs())}
          timeFormat={() => store.settings.timeFormat}
          onSwitch={id => store.switchWorld(id)}
          onRename={(id, name) => {
            const result = store.renameWorld(id, name);

            if (!result.ok) {
              store.pushToast(result.error);

              return false;
            }

            return true;
          }}
          onCreate={name => {
            const result = store.addWorld(name);

            if (!result.ok) {
              store.pushToast(result.error);

              return false;
            }

            store.switchWorld(result.id);

            return true;
          }}
          onDelete={id => store.deleteWorld(id)}
          onClose={close}
        />
      </Show>

      <Show when={trackDraft()} keyed>
        {resolved => (
          <TrackDialog
            mode={resolved.mode}
            initial={resolved.initial}
            eventCount={store.activeWorld().events.filter(event => event.trackId === resolved.initial.id).length}
            onSave={track => store.upsertTrack(track)}
            onDelete={id => {
              const ok = store.deleteTrack(id);

              if (!ok) store.pushToast("The last track can't be deleted.");

              return ok;
            }}
            onClose={close}
          />
        )}
      </Show>

      <Show when={dialogStore.active() === "settings"}>
        <SettingsDrawer
          settings={store.settings}
          nowSec={props.nowSec}
          onSet={(key, value) => store.setSetting(key, value)}
          onCookieSettings={() => {
            close();
            props.setCookieVisible(true);
          }}
          onClose={close}
        />
      </Show>
    </>
  );
}
