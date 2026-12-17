import type { CommandData, ChatInputCommand } from "commandkit";
import { MessageFlags, PermissionFlagsBits } from "discord.js";
import Leaderboards from "@/app/models/Leaderboards";
import BotError from "@/app/utils/error";

export const command: CommandData = {
    name: "unset",
    description: "Remove the default Trackbear leaderboard for this server",
    description_localizations: { fr: "Supprime le classement Trackbear par défaut du serveur" },
    default_member_permissions: PermissionFlagsBits.ManageChannels.toString()
}

export const chatInput: ChatInputCommand = async ({interaction}) => {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
        if (!interaction.guild) throw new BotError(`Sorry, this command only works inside a server.`);
        const guildId = interaction.guild.id;
        
        // Remove the guild entry from the database
        await Leaderboards.destroy({ where: { guildId } });
        await interaction.editReply(`Farewell! This server doesn’t have a leaderboard anymore.`);

    } catch (error) {
        if (error instanceof BotError) {
            console.error("Leaderboard reset error.", error.originalError);
            await interaction.editReply(`❌ ${error.message}`);
        } else {
            console.error(error);
            await interaction.editReply(`❌ Whoops! Something went wrong while trying to reset the server leaderboard.`);
        }
    }
}