import type { CommandData, ChatInputCommand } from "commandkit";
import { ApplicationCommandOptionType, MessageFlags, PermissionFlagsBits } from "discord.js";
import { pingLeaderboard } from "@/app/utils/trackbear";
import Leaderboards from "@/app/models/Leaderboards";
import BotError from "@/app/utils/error";

export const command: CommandData = {
    name: "set",
    description: "Set the default Trackbear leaderboard for this server",
    description_localizations: { fr: "Définit le classement Trackbear par défaut du serveur" },
    default_member_permissions: PermissionFlagsBits.ManageChannels.toString(),
    options: [{
        name: "id",
        description: "Trackbear Leaderboard Id",
        description_localizations: { fr: "L'identifiant du classement Trackbear" },
        type: ApplicationCommandOptionType.String,
        required: true
    }]
}

export const chatInput: ChatInputCommand = async ({interaction}) => {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
        if (!interaction.guild) throw new BotError(`Sorry, this command only works inside a server.`);
        const guildId = interaction.guild.id;
        const leaderboardId = interaction.options.getString("id", true);

        // Check if the bot has access to the leaderboard data
        const { title, url } = await pingLeaderboard(leaderboardId);
        // Add the leaderboard to the database
        await Leaderboards.upsert({ guildId, leaderboardId });

        await interaction.editReply(`Done! [“${title}”](${url}) has been set as the new default server leaderboard.`);
    
    } catch (error) {
        if (error instanceof BotError) {
            console.error("Leaderboard set up error.", error.originalError);
            await interaction.editReply(`❌ ${error.message}`);
        } else {
            console.error(error);
            await interaction.editReply(`❌ Whoops ! Something went wrong while trying to define a new default leaderboard.`);
        }
    }
}