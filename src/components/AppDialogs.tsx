import { Show, type JSX } from "solid-js";
import { createAppStore, secOf } from "../state/store";
import type { Clock } from "../state/clock";
import type { TimeElement, Track } from "../state/types";
import { EventDialog } from "./dialogs/EventDialog";
import { DateTimeDialog } from "./dialogs/DateTimeDialog";
import { WorldsDialog } from "./dialogs/WorldsDialog";
import { SettingsDrawer } from "./dialogs/SettingsDrawer";
import { TrackDialog } from "./dialogs/TrackDialog";

export type ActiveDialog =
  | { kind: "event"; mode: "create" | "edit"; initial: TimeElement }
  | { kind: "dateTime" }
  | { kind: "worlds" }
  | { kind: "track"; mode: "create" | "edit"; track: Track }
  | { kind: "settings" };

export function AppDialogs(props: {
  store: ReturnType<typeof createAppStore>;
  clock: Pick<Clock, "nowMs">;
  activeDialog: () => ActiveDialog | null;
  closeDialog: () => void;
  nowSec: () => number;
  setCookieVisible: (visible: boolean) => void;
}): JSX.Element {
  const {store} = props;
  const {closeDialog} = props;

  const dialogOf = <Kind extends ActiveDialog["kind"]>(kind: Kind) => {
    const dialog = props.activeDialog();

    
return dialog?.kind === kind ? (dialog as Extract<ActiveDialog, { kind: Kind }>) : null;
  };

  return (
    <>
      <Show when={dialogOf("event")} keyed>
        {(dialog) => (
          <EventDialog
            mode={dialog.mode}
            initial={dialog.initial}
            tracks={store.activeWorld().tracks}
            timeFormat={store.settings.timeFormat}
            nowSec={props.nowSec()}
            onSave={(event) => {
              store.upsertEvent(event);
              closeDialog();
            }}
            onDelete={(id) => {
              store.deleteEvent(id);
              closeDialog();
            }}
            onClose={closeDialog}
          />
        )}
      </Show>

      <Show when={dialogOf("dateTime")}>
        <DateTimeDialog
          valueSec={props.nowSec()}
          timeFormat={store.settings.timeFormat}
          onApply={(sec) => {
            store.setTime(sec);
            closeDialog();
          }}
          onClose={closeDialog}
        />
      </Show>

      <Show when={dialogOf("worlds")}>
        <WorldsDialog
          worlds={() => store.worlds()}
          activeId={() => store.activeWorld().id}
          liveSecOf={(world) => secOf(world, props.clock.nowMs())}
          timeFormat={() => store.settings.timeFormat}
          onSwitch={(id) => store.switchWorld(id)}
          onRename={(id, name) => {
            const result = store.renameWorld(id, name);

            if (!result.ok) {
              store.pushToast(result.error);
              
return false;
            }

            
return true;
          }}
          onCreate={(name) => {
            const result = store.addWorld(name);

            if (!result.ok) {
              store.pushToast(result.error);
              
return false;
            }

            store.switchWorld(result.id);
            
return true;
          }}
          onDelete={(id) => store.deleteWorld(id)}
          onClose={closeDialog}
        />
      </Show>

      <Show when={dialogOf("track")} keyed>
        {(dialog) => (
          <TrackDialog
            mode={dialog.mode}
            initial={dialog.track}
            eventCount={store.activeWorld().events.filter((event) => event.trackId === dialog.track.id).length}
            onSave={(track) => store.upsertTrack(track)}
            onDelete={(id) => {
              const ok = store.deleteTrack(id);

              if (!ok) store.pushToast("The last track can't be deleted.");
              
return ok;
            }}
            onClose={closeDialog}
          />
        )}
      </Show>

      <Show when={dialogOf("settings")}>
        <SettingsDrawer
          settings={store.settings}
          nowSec={props.nowSec}
          onSet={(key, value) => store.setSetting(key, value)}
          onCookieSettings={() => {
            closeDialog();
            props.setCookieVisible(true);
          }}
          onClose={closeDialog}
        />
      </Show>
    </>
  );
}
