import type { JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import type { IconComponent, IconSize } from "./icon/IconFrame";
import styles from "./Note.module.scss";

const NOTE_ICON_SIZE: IconSize = "s12";

type NoteProps = {
  icon: IconComponent;
  children: JSX.Element;
};

export function Note({ icon: Icon, children }: NoteProps) {
  return (
    <div class={styles.note}>
      <Icon color={FP.subSoft} size={NOTE_ICON_SIZE} />
      {children}
    </div>
  );
}
