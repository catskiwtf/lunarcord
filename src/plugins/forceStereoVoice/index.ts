/*
 * Lunarcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";

const logger = new Logger("ForceStereoVoice");

const settings = definePluginSettings({
    micCapture: {
        type: OptionType.BOOLEAN,
        description: "Request 2 channels when Discord opens your microphone",
        default: true
    },
    sdpMunging: {
        type: OptionType.BOOLEAN,
        description: "Ask peer connections to use stereo Opus instead of mono",
        default: true
    }
});

function addStereoFmtp(sdp: string): string {
    const lines = sdp.split(/\r?\n/);

    const opusPayloads = new Set(
        lines.flatMap(line => {
            const m = line.match(/^a=rtpmap:(\d+) opus\//i);
            return m ? [m[1]] : [];
        })
    );
    if (!opusPayloads.size) return sdp;

    return lines.map(line => {
        const fmtp = line.match(/^a=fmtp:(\d+) (.*)$/);
        if (!fmtp || !opusPayloads.has(fmtp[1])) return line;

        const params = fmtp[2].split(";").filter(Boolean);
        const keys = new Set(params.map(p => p.split("=")[0]));
        if (!keys.has("stereo")) params.push("stereo=1");
        if (!keys.has("sprop-stereo")) params.push("sprop-stereo=1");

        return `a=fmtp:${fmtp[1]} ${params.join(";")}`;
    }).join("\r\n");
}

type CreateDescFn = (this: RTCPeerConnection, ...args: any[]) => Promise<RTCSessionDescriptionInit>;
type SetLocalDescFn = (this: RTCPeerConnection, desc?: RTCSessionDescriptionInit) => Promise<void>;

let origGetUserMedia: typeof navigator.mediaDevices.getUserMedia;
let origCreateOffer: CreateDescFn;
let origCreateAnswer: CreateDescFn;
let origSetLocalDescription: SetLocalDescFn;

function patchedCreateOffer(this: RTCPeerConnection, ...args: any[]) {
    return origCreateOffer.apply(this, args).then(desc => {
        if (settings.store.sdpMunging && desc.sdp) desc.sdp = addStereoFmtp(desc.sdp);
        return desc;
    });
}

function patchedCreateAnswer(this: RTCPeerConnection, ...args: any[]) {
    return origCreateAnswer.apply(this, args).then(desc => {
        if (settings.store.sdpMunging && desc.sdp) desc.sdp = addStereoFmtp(desc.sdp);
        return desc;
    });
}

function patchedSetLocalDescription(this: RTCPeerConnection, desc?: RTCSessionDescriptionInit) {
    if (settings.store.sdpMunging && desc?.sdp) {
        desc = { ...desc, sdp: addStereoFmtp(desc.sdp) };
    }
    return origSetLocalDescription.call(this, desc);
}

function patchedGetUserMedia(this: MediaDevices, constraints?: MediaStreamConstraints) {
    if (settings.store.micCapture && constraints?.audio) {
        const audio = constraints.audio === true ? {} : { ...constraints.audio };
        constraints = {
            ...constraints,
            audio: { ...audio, channelCount: { ideal: 2, min: 1, max: 2 } }
        };
    }
    return origGetUserMedia.call(this, constraints);
}

export default definePlugin({
    name: "ForceStereoVoice",
    authors: [Devs.Ven],
    description: "Tries to force stereo audio in voice calls instead of Discord's default mono downmix",
    tags: ["Voice"],
    settings,

    start() {
        origGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = patchedGetUserMedia.bind(navigator.mediaDevices);

        origCreateOffer = RTCPeerConnection.prototype.createOffer as CreateDescFn;
        origCreateAnswer = RTCPeerConnection.prototype.createAnswer as CreateDescFn;
        origSetLocalDescription = RTCPeerConnection.prototype.setLocalDescription as SetLocalDescFn;

        (RTCPeerConnection.prototype as any).createOffer = patchedCreateOffer;
        (RTCPeerConnection.prototype as any).createAnswer = patchedCreateAnswer;
        (RTCPeerConnection.prototype as any).setLocalDescription = patchedSetLocalDescription;

        logger.info("Patched getUserMedia and RTCPeerConnection for stereo audio");
    },

    stop() {
        if (origGetUserMedia) navigator.mediaDevices.getUserMedia = origGetUserMedia;
        if (origCreateOffer) (RTCPeerConnection.prototype as any).createOffer = origCreateOffer;
        if (origCreateAnswer) (RTCPeerConnection.prototype as any).createAnswer = origCreateAnswer;
        if (origSetLocalDescription) (RTCPeerConnection.prototype as any).setLocalDescription = origSetLocalDescription;
    }
});
