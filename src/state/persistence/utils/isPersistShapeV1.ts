import type { PersistShapeV1 } from "../../types";

export function isPersistShapeV1(value: unknown): value is PersistShapeV1 {
  const isObject = typeof value === "object" && value != null;

  if (isObject) {
    return "v" in value && value.v === 1;
  }

  
return false;
}
