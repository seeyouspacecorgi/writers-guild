import type { CommandData } from "commandkit";
import { PermissionFlagsBits } from "discord.js";

export const command: CommandData = {
    name: "award",
    description: "Manage server achievements",
    description_localizations: { fr: "Gérer les succès du serveur" },
    default_member_permissions: PermissionFlagsBits.ManageRoles.toString()
}