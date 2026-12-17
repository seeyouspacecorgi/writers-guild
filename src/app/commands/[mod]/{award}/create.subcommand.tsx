import { type CommandData, type ChatInputCommand, type OnModalKitSubmit, FileUpload, Label, Modal, ShortInput, StringSelectMenu, StringSelectMenuOption } from "commandkit";
import { MessageFlags, PermissionFlagsBits } from "discord.js";
import Achievements from "@/app/models/Achievements";
import BotError from "@/app/utils/error";

export const command: CommandData = {
    name: "create",
    description: "Create a new achievement",
    description_localizations: { fr: "Créer un nouveau succès" },
    default_member_permissions: PermissionFlagsBits.ManageRoles.toString()
}

// Achievement creation modal
export const chatInput: ChatInputCommand = async ({ interaction }) => {
    const modal = (
        <Modal customId="achievement-create" title="Créer un succès" onSubmit={modalSubmit}>
            <Label label="Titre du succès">
                <ShortInput customId="title" required />
            </Label>
            <Label label="Description du succès">
                <ShortInput customId="description" required />
            </Label>
            <Label label="Qui peut décerner ce succès?">
                <StringSelectMenu customId="attribution" required>
                    <StringSelectMenuOption label="Un modérateur" value="mod"/>
                    <StringSelectMenuOption label="Un membre à lui-même" value="self"/>
                    <StringSelectMenuOption label="Un membre à un autre membre" value="user"/>
                </StringSelectMenu>
            </Label>
            <Label label="Groupe (pour les succès mutuellement exclusifs)">
                <ShortInput customId="group" />
            </Label>
            <Label label="Emoji (n'oublie pas de renommer le fichier)">
                <FileUpload customId="emoji" maxValues={1} required />
            </Label>
        </Modal>
    )
    await interaction.showModal(modal);
}

// When the modal is submitted
const modalSubmit: OnModalKitSubmit = async (interaction, context) => {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
        if (!interaction.guild) throw new BotError(`This command only works inside a server.`);
        const guildId = interaction.guild.id;
        const title = interaction.fields.getTextInputValue("title");
        const description = interaction.fields.getTextInputValue("description");
        const attribution = interaction.fields.getStringSelectValues("attribution")[0];
        const group = interaction.fields.getTextInputValue("group");
        const emoji = interaction.fields.getUploadedFiles("emoji")?.first();
        if (!emoji) throw new BotError(`Uh-oh, something went wrong with your emoji file.`);
        if (attribution !== "self" && attribution !== "user" && attribution !== "mod") throw new BotError(`You need to pick one attribution option.`);

        // Create an emoji for the bot to use as a badge
        const emojiName = emoji.name.toLowerCase().replace(/\.[^.]+$/, "").replace(/[^a-z0-9]/g, "_").substring(0, 32);
        const { id: emojiId } = await interaction.client.application.emojis.create({
            attachment: emoji.url,
            name: emojiName,
        }).catch(error => { throw new BotError(`Sorry, I couldn’t add the emoji to my library.`, error) });

        // Create a vanity role
        const { id: roleId } = await interaction.guild.roles.create({
            name: title,
            permissions: [],
            reason: `Achievement created by ${interaction.user.tag}`
        }).catch(error => { throw new BotError(`Sorry, I couldn’t add the role to the server.`, error) });

        // Add the achievement to the database
        await Achievements.create({ guildId, title, description, roleId, emojiId, attribution, group });
        await interaction.editReply(`Done! “<@&${roleId}>” is now a part of your server’s achievements.`);

    } catch (error) {
        if (error instanceof BotError) {
            console.error("Achievement creation error.", error.originalError);
            await interaction.editReply(`❌ ${error.message}`);
        } else {
            console.error(error);
            await interaction.editReply(`❌ Whoops ! Something went wrong while making this achievement.\nMake sure to check for any stray role or emoji I might have created.`);
        }
    }
    context.dispose();
};