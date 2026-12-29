#!/usr/bin/env node

import path from "node:path";
import { main, programName } from "../src/cli.js";

// The package is agreefirst; sdd-flow, its name until 0.9, stays a second
// name of the same command, so nothing breaks where it is already in use.
const program = programName(path.basename(process.argv[1] ?? ""));

main(process.argv.slice(2), { program }).catch((error) => {
  console.error(`${program}: ${error.message}`);
  process.exitCode = 1;
});
