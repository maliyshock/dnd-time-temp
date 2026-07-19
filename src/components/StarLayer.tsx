import { createSignal, onCleanup, onMount, Show, type JSX } from "solid-js";
import { StarField } from "./WorldContainer/StarField";
import styles from "./StarLayer.module.scss";

type StarLayerProps = {
  show: () => boolean;
  alpha: () => number;
  running: () => boolean;
  day: () => number;
};

export function StarLayer(props: StarLayerProps): JSX.Element {
  let layerRef: HTMLDivElement | undefined;
  const [width, setWidth] = createSignal(0);
  const [height, setHeight] = createSignal(0);

  onMount(() => {
    if (!layerRef) return;
    const observer = new ResizeObserver(() => {
      setWidth(layerRef!.clientWidth);
      setHeight(layerRef!.clientHeight);
    });

    observer.observe(layerRef);
    onCleanup(() => observer.disconnect());
  });

  return (
    <div ref={layerRef} class={styles.starLayer}>
      <Show when={props.show()}>
        <StarField width={width} height={height} alpha={props.alpha} running={props.running} day={props.day} />
      </Show>
    </div>
  );
}
