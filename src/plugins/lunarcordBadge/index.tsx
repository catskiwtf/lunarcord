/*
 * Lunarcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addProfileBadge, BadgePosition, BadgeRarity, removeProfileBadge } from "@api/Badges";
import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";
import { Activity } from "@vencord/discord-types";
import { ActivityType } from "@vencord/discord-types/enums";
import { FluxDispatcher, PresenceStore } from "@webpack/common";

// The exact activity name Lunarcord clients broadcast and look for.
// Fully visible to everyone as an ordinary "Playing Lunarcord" status,
// the same way any other game/activity status is visible - this is not
// a hidden signal, just a status we also render a badge for.
const MARKER_NAME = "Lunarcord";

const MOON_ICON = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#f3dc8b" d="M21 14.5A9.5 9.5 0 0 1 9.5 3a9.5 9.5 0 1 0 11.5 11.5z"/></svg>'
);

const settings = definePluginSettings({
    broadcast: {
        type: OptionType.BOOLEAN,
        description: "Show a \"Playing Lunarcord\" status so other people can tell (and see a badge)",
        default: true,
        restartNeeded: false
    }
});

function hasLunarcordActivity(userId: string): boolean {
    const activities: Activity[] = PresenceStore.getActivities?.(userId) ?? [];
    return activities.some(a => a.type === ActivityType.PLAYING && a.name === MARKER_NAME);
}

const LunarcordBadge = {
    id: "lunarcord_client_badge",
    description: "Uses Lunarcord",
    infoLabel: "Lunarcord",
    rarity: BadgeRarity.RARE,
    iconSrc: MOON_ICON,
    largeIconSrc: MOON_ICON,
    position: BadgePosition.START,
    shouldShow: ({ userId }: { userId: string; }) => hasLunarcordActivity(userId)
};

function broadcast() {
    FluxDispatcher.dispatch({
        type: "LOCAL_ACTIVITY_UPDATE",
        socketId: "LunarcordBadge",
        activity: settings.store.broadcast
            ? { name: MARKER_NAME, type: ActivityType.PLAYING } as Activity
            : null
    });
}

export default definePlugin({
    name: "LunarcordBadge",
    authors: [Devs.Ven],
    description: "Shows a moon badge for other people using Lunarcord, by broadcasting a plain, visible \"Playing Lunarcord\" status that other Lunarcord/Equicord clients recognize",
    tags: ["Activity"],
    settings,

    start() {
        addProfileBadge(LunarcordBadge);
        broadcast();
    },

    stop() {
        removeProfileBadge(LunarcordBadge);
        FluxDispatcher.dispatch({
            type: "LOCAL_ACTIVITY_UPDATE",
            socketId: "LunarcordBadge",
            activity: null
        });
    },

    flux: {
        CONNECTION_OPEN() {
            broadcast();
        }
    }
});
