import { createSignal, onMount, Show, type JSX } from "solid-js";
import { Stars } from "./Stars";
import styles from "./StarLayer.module.scss";
import { store } from "../../state/appStore";

type LayerSize = {
  width: number;
  height: number;
};

export function StarLayer(): JSX.Element {
  const [layerElement, setLayerElement] = createSignal<HTMLDivElement>();
  const [layerSize, setLayerSize] = createSignal<LayerSize>();

  onMount(() => {
    const layer = layerElement();

    if (!layer) {
      return;
    }

    setLayerSize({ width: layer.clientWidth, height: layer.clientHeight });
  });

  return (
    <div ref={setLayerElement} class={styles.starLayer}>
      <Show when={store.settings.showStars ? layerSize() : undefined}>{size => <Stars width={size().width} height={size().height} />}</Show>
    </div>
  );
}
