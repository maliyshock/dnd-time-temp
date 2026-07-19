import { createSignal, type Accessor } from "solid-js";
import { store } from "./appStore";

export type UiStore = {
  stepsVisible: Accessor<boolean>;
  setStepsVisible: (visible: boolean) => void;
  cookieVisible: Accessor<boolean>;
  setCookieVisible: (visible: boolean) => void;
};

type CreateUiStoreArgs = {
  cookieVisibleInitially?: boolean;
};

export function createUiStore(args: CreateUiStoreArgs = {}): UiStore {
  const [stepsVisible, setStepsVisible] = createSignal(false);
  const [cookieVisible, setCookieVisible] = createSignal(args.cookieVisibleInitially ?? false);

  return {
    stepsVisible,
    setStepsVisible,
    cookieVisible,
    setCookieVisible,
  };
}

export const uiStore = createUiStore({ cookieVisibleInitially: store.consent() === null });
