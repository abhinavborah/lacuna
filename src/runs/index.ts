import type { RunResult } from "@/contract";
import saved from "./saved.json";

/** Runs that ship with the app: the real model runs of the test pass. C-0394 and C-0401 have none on purpose. */
export const savedRuns = saved as RunResult[];
