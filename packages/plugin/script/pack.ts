#!/usr/bin/env bun
import path from "node:path"
import { pack } from "@opencode/script/pack"

// The app's and desktop's internal protocol and the API only the built-in plugins use stay in the workspace.
await pack(path.resolve(import.meta.dir, ".."), { workspaceOnly: ["./gui/host", "./gui/builtin"] })
