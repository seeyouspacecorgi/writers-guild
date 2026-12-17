import type { CommandData , ChatInputCommand } from "commandkit";
import { EmbedBuilder, MessageFlags } from "discord.js";

export const command: CommandData = {
    name: "help",
    description: "Show available commands",
    description_localizations: { fr: "Affiche les commandes disponibles" }
}

export const chatInput: ChatInputCommand = async ({interaction, client}) => {
    const commands = await client.application.commands.fetch({ locale: interaction.locale });
    const embed = new EmbedBuilder();

    embed.setTitle(`${client.user.displayName} à votre service!`)
    embed.setDescription(`Besoin d’un coup de main ? Voici les commandes que vous pouvez utiliser pour faire des merveilles sur ce serveur.`)

    // Filter commands by user permission and sort alphabetically before adding to the embed
    commands.filter(command => command.defaultMemberPermissions === null || interaction.memberPermissions?.has(command.defaultMemberPermissions))
            .sort((a, b) => a.name.localeCompare(b.name))
            .forEach(command => embed.addFields({
                name:`/${command.name}`, 
                value: `${command.descriptionLocalized ?? command.description}`
            }))

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}