import type { CommandData } from "commandkit";
import { PermissionFlagsBits } from "discord.js";

export const command: CommandData = {
    name: "mod",
    description: "Configure the bot",
    description_localizations: { fr: "Paramétrer le bot" },
    default_member_permissions: PermissionFlagsBits.ManageChannels.toString(),
}