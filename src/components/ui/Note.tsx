import type { JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import type { IconComponent, IconSize } from "./icon/IconFrame";
import styles from "./Note.module.scss";

const NOTE_ICON_SIZE: IconSize = "tiny";

type NoteProps = {
  icon: IconComponent;
  children: JSX.Element;
};

export function Note(props: NoteProps) {
  return (
    <div class={styles.note}>
      <props.icon color={FP.subSoft} size={NOTE_ICON_SIZE} />
      {props.children}
    </div>
  );
}
