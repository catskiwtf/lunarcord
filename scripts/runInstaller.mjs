/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import "./checkNodeVersion.js";

import { chmodSync, existsSync } from "fs";
import { execFileSync } from "child_process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const BASE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
// Lunarcord doesn't have a GitHub release to download installer binaries
// from, so instead of fetching one over the network, we ship a prebuilt
// Lunarcord-branded installer (a rebrand of Equicord's Equilotl) right in
// the repo and run that.
const BUNDLED_DIR = join(BASE_DIR, "resources", "installer");

function byArch(files) {
    return files[process.arch] ?? files.default;
}

function getFilename() {
    switch (process.platform) {
        case "win32":
            return byArch({
                arm64: "LunarcordCli-arm64.exe",
                default: "LunarcordCli.exe"
            });
        case "darwin":
            return byArch({
                x64: "LunarcordCli-x64",
                arm64: "LunarcordCli-arm64-darwin",
                default: "LunarcordCli-universal"
            });
        case "linux":
            return byArch({
                arm64: "LunarcordCli-linux-arm64",
                default: "LunarcordCli-Linux"
            });
        default:
            throw new Error("Unsupported platform: " + process.platform);
    }
}

function ensureBinary() {
    const filename = getFilename();
    const bundledFile = join(BUNDLED_DIR, filename);

    if (!existsSync(bundledFile)) {
        throw new Error(
            `No bundled Lunarcord installer found for this platform (expected ${bundledFile}). ` +
            "Build resources/installer/* yourself or grab them from a Lunarcord release."
        );
    }

    if (process.platform !== "win32") chmodSync(bundledFile, 0o755);

    return bundledFile;
}

const installerBin = ensureBinary();

console.log("Now running Installer...");

const argStart = process.argv.indexOf("--");
const args = argStart === -1 ? [] : process.argv.slice(argStart + 1);

try {
    execFileSync(installerBin, args, {
        stdio: "inherit",
        env: {
            ...process.env,
            LUNARCORD_USER_DATA_DIR: BASE_DIR,
            LUNARCORD_DIRECTORY: join(BASE_DIR, "dist/desktop"),
            LUNARCORD_DEV_INSTALL: "1"
        }
    });
} catch {
    console.error("Something went wrong. Please check the logs above.");
}
