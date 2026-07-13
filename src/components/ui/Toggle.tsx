import styles from "./Toggle.module.scss";

export function Toggle(props: { on: boolean; onChange: (value: boolean) => void }) {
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
