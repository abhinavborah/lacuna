import type { RunResult } from "@/contract";
import { exampleRun } from "./example";

/** Runs that ship with the app. Every run here is a real model run, except mode "example". */
export const savedRuns: RunResult[] = [exampleRun];
