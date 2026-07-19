import styles from "./Toggle.module.scss";

type ToggleProps = {
  on: boolean;
  onChange: (value: boolean) => void;
};

export function Toggle(props: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.on}
      class={styles.track}
      classList={{ [styles.on]: props.on }}
      onClick={() => props.onChange(!props.on)}
    >
      <div class={styles.knob} />
    </button>
  );
}
