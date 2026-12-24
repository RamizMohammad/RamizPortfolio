"use client";

import { useSyncExternalStore } from "react";
import { BANNER } from "./art";

const never = () => () => {};

/** The ASCII wordmark for text mode. Drawn in the browser only, so it isn't the first thing a crawler or an AI agent reads. */
export default function AsciiBanner() {
  return <>{useSyncExternalStore(never, () => BANNER, () => "")}</>;
}
