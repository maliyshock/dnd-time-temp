import { createContext, useContext, type Accessor } from "solid-js";
import type { SkyGradient } from "../../utils/skymath";

export const SkyContext = createContext<Accessor<SkyGradient>>();

export function useSky(): Accessor<SkyGradient> {
  const sky = useContext(SkyContext);

  if (sky === undefined) throw new Error("useSky must be used within a SkyContext.Provider");

  return sky;
}
