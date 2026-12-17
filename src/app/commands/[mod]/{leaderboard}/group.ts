import type { CommandData } from "commandkit";
import { PermissionFlagsBits } from "discord.js";

export const command: CommandData = {
    name: "leaderboard",
    description: "Manage server Trackbear leaderboard",
    description_localizations: { fr: "Gérer le classement Trackbear du serveur" },
    default_member_permissions: PermissionFlagsBits.ManageChannels.toString()
}