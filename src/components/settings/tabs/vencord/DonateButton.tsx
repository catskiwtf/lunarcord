/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Flex } from "@components/Flex";
import { Heart } from "@components/Heart";
import { OpenExternalIcon } from "@components/Icons";
import { DonateButton, InviteButton } from "@components/settings/DonateButton";
import BadgeAPI from "@plugins/_api/badges";
import { DONOR_ROLE_ID, VC_GUILD_ID } from "@utils/constants";
import { copyWithToast, openInviteModal } from "@utils/discord";
import { GuildMemberStore, showToast } from "@webpack/common";

export const isDonor = (userId: string) => !!(
    BadgeAPI.getDonorBadges(userId)?.length > 0
    || GuildMemberStore?.getMember(VC_GUILD_ID, userId)?.roles.includes(DONOR_ROLE_ID)
);

const ETH_ADDRESS = "0x227593492D665E4305ce2d079A037c8f938da18F";
const INVITE_CODE = "h8C6uSvMX4";

export function DonateButtonComponent({ donated = false }) {
    if (!donated) return (
        <Flex>
            <Button variant="none" size="medium" type="button" className="vc-donate-support-button" style={{ marginTop: "1em" }}
                onClick={() => copyWithToast(ETH_ADDRESS, "ETH address copied!")}>
                <Heart />
                Donate ETH
            </Button>
            <Button variant="none" size="medium" type="button" className="vc-invite-support-button" style={{ marginTop: "1em" }}
                onClick={() => openInviteModal(INVITE_CODE).catch(() => showToast({ text: "Invalid or expired invite" }))}>
                Invite
                <OpenExternalIcon className="vc-invite-link" />
            </Button>
        </Flex>
    );

    return (
        <Flex>
            <DonateButton
                equicord={true}
                className=""
                style={{ marginTop: "1em" }} />
            <InviteButton
                className=""
                style={{ marginTop: "1em" }} />
        </Flex>
    );
}
