import { FP } from "../../styles/tokens";
import { Icon, type IconKind } from "./icons";
import styles from "./IconBtn.module.scss";

export function IconBtn(props: { kind: IconKind; color?: string; onClick?: () => void; title?: string }) {
  return (
    <button
      type="button"
      class={styles.iconBtn}
      title={props.title}
      aria-label={props.title}
      onClick={() => props.onClick?.()}
    >
      <Icon kind={props.kind} color={props.color ?? FP.primaryDeep} size={14} />
    </button>
  );
}
