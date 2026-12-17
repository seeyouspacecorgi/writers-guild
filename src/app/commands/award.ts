import type { CommandData , ChatInputCommand, AutocompleteCommand } from "commandkit";
import { ApplicationCommandOptionType, PermissionFlagsBits, MessageFlags, EmbedBuilder } from "discord.js";
import { Op } from "sequelize";
import Achievements from "@/app/models/Achievements";
import BotError from "@/app/utils/error";

export const command: CommandData = {
    name: "award",
    description: "Award an achievement to another member or yourself",
    description_localizations: { fr: "Décerner un succès à un autre membre ou à vous même" },
    options: [{
        name: "user",
        description: "Member to award the achievement to",
        description_localizations: { fr: "Membre à qui décerner le succès" },
        type: ApplicationCommandOptionType.User,
        required: true
    },{
        name: "achievement",
        description: "Achievement to award",
        description_localizations: { fr: "Succès à décerner" },
        type: ApplicationCommandOptionType.String,
        required: true,
        autocomplete: true
    }]
}

// Achievement field autocomplete
export const autocomplete: AutocompleteCommand = async ({ interaction }) => {
    try {
        const focused = interaction.options.getFocused(true);
        const target = interaction.options.get("user");

        // Filter out achievements based on permission, then based on the target field
        const isMod = interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ?? false;
        const isSelf = target?.value === interaction.user.id;
        const exclude: Array<"mod" | "user" | "self"> = [];
        if (!isMod) exclude.push("mod");
        if (target && isSelf) exclude.push("user");
        else if (target && !isSelf) exclude.push("self");

        const achievements = await Achievements.findAll({ where: { guildId: interaction.guild!.id, attribution: { [Op.notIn]: exclude} }});
        const choices = achievements.map(choice => ({ name: choice.title, value: choice.roleId }))

        // If the autocomplete field isn't empty, filter out the remaining options
        if (focused.value) {
            interaction.respond(choices.filter(choice => choice.name.toLowerCase().includes(focused.value.toLowerCase())).slice(0, 25));
        } else {
            interaction.respond(choices.slice(0, 25));
        }

    } catch (error) {
        console.log("Autocomplete error", error);
    }
};

export const chatInput: ChatInputCommand = async ({ interaction }) => {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
        if (!interaction.guild) throw new BotError(`Sorry, this command only works inside a server.`);
        const user = interaction.options.getUser("user");
        if (!user) throw new BotError(`I looked everywhere but I couldn’t find the member to give them the achievement.`);
        const target = await interaction.guild.members.fetch(user.id);
        const roleId = interaction.options.getString("achievement", true);
        
        // Check if the achievement exists in the database and the role exists in the server
        const achievement = await Achievements.findOne({ where: { guildId: interaction.guild.id, roleId } });
        if (!achievement || !interaction.guild.roles.cache.get(roleId)) throw new BotError(`I couldn’t find the achievement you want to award on the server, sorry.`);

        // Check if the user is allowed to award it
        const isMod = interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ?? false;
        const isSelf = target.id === interaction.user.id;
        if (achievement.attribution === "mod" && !isMod) throw new BotError(`Only moderators can hand out this achievement. It’s a special reward.`);
        if (achievement.attribution === "self" && !isSelf) throw new BotError(`That achievement can’t be given to others. It’s up to them to decide if they deserve it.`);
        if (achievement.attribution === "user" && isSelf) throw new BotError(`You can’t award this one to yourself, it’s meant to be given to you by someone else.`); 
        
        // Check if the target already has the role
        if (target.roles.cache.has(roleId)) throw new BotError(`${target.displayName} has already earned ${achievement.title}.`)
        
        // Remove any mutually exclusive roles
        if (achievement.group) {
            const group = await Achievements.findAll({ where: { guildId: interaction.guild.id, group: achievement.group, roleId: { [Op.in]: target.roles.cache.map(role => role.id) } }});
            await target.roles.remove(group.map(a => a.roleId), `Achievement replaced with ${achievement.title}`);
        }
        await target.roles.add(roleId, `Achievement awarded by ${interaction.user.tag}`);

        // Announce success
        const emoji = await interaction.client.application.emojis.fetch(achievement.emojiId);
        const embed = new EmbedBuilder()
            .setAuthor({
                name: isSelf ? `${target.displayName} a débloqué un succès!` : `${interaction.user.displayName} a décerné un succès à ${target.displayName}!`,
                iconURL: interaction.user.displayAvatarURL()
            })
            .setTitle(achievement.title)
            .setDescription(`*${achievement.description}*`)
            .setThumbnail(emoji.imageURL({ extension: "webp", size: 256 }))

        if (interaction.channel?.isSendable()) await interaction.channel?.send({ embeds: [embed] });
        
        // Delete the ephemeral reply
        await interaction.deleteReply();

    } catch (error) {
        if (error instanceof BotError) {
            console.error("Achievement award failed.", error.originalError);
            await interaction.editReply(`❌ ${error.message}`);
        } else {
            console.error(error);
            await interaction.editReply(`❌ Sorry, something went wrong on my end and I couldn’t award the achievement for you.`);
        }
    }
}