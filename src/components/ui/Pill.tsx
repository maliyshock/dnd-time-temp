import { createUniqueId, mergeProps, type JSX } from "solid-js";
import { Icon, type IconSize, type IconVariant } from "./icon/Icon";
import styles from "./Pill.module.scss";

type PillProps = {
  icon: IconVariant;
  children: JSX.Element;
  value: string;
  onClick: () => void;
  size?: IconSize;
  adaptive?: boolean;
};

export function Pill(incomingProps: PillProps): JSX.Element {
  const props = mergeProps({ size: "medium" as const }, incomingProps);
  const labelId = createUniqueId();
  const valueId = createUniqueId();

  return (
    <span class={styles.pill} classList={{ [styles[props.size]]: true, [styles.adaptive]: props.adaptive }}>
      <span id={labelId} class={styles.label}>
        {props.children}
      </span>
      <button type="button" class={styles.badge} onClick={() => props.onClick()} aria-labelledby={`${labelId} ${valueId}`}>
        <Icon variant={props.icon} color="currentColor" size={props.size} />
        <span id={valueId} class={styles.value}>
          {props.value}
        </span>
        <span class={styles.chevron}>
          <Icon variant="chevron-right" color="currentColor" size={props.size} />
        </span>
      </button>
    </span>
  );
}
