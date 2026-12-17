
import { type CommandData , type ChatInputCommand, Container, MediaGallery, MediaGalleryItem, TextDisplay, Separator } from "commandkit";
import { AttachmentBuilder, ApplicationCommandOptionType, MessageFlags, SeparatorSpacingSize } from "discord.js";
import type { GuildMember } from "discord.js" with { "resolution-mode": "require" }; // TS error fix
import { Op } from "sequelize";
import Achievements from "@/app/models/Achievements";
import Canvas from "@napi-rs/canvas";

export const command: CommandData = {
    name: "showcase",
    description: "Display achievements for the server or a specific member",
    description_localizations: { fr: "Affiche les succès du serveur ou d’un membre" },
    options: [{
        name: "user",
        description: "Member whose achievements you want to view",
        description_localizations: { fr: "Afficher les succès de ce membre" },
        type: ApplicationCommandOptionType.User,
        required: false
    },{
        name: "public",
        description: "Show to everyone",
        description_localizations: { fr: "Afficher pour tout le monde" },
        type: ApplicationCommandOptionType.Boolean,
        required: false
    }]
}

export const chatInput: ChatInputCommand = async ({interaction}) => {
    if (!interaction.guild) return interaction.reply({ content: `Sorry, this command only works inside a server.`, flags: MessageFlags.Ephemeral });
    const target = interaction.options.getUser("user");
    const isPublic = interaction.options.getBoolean("public");
    await interaction.deferReply({ flags: isPublic ? undefined : MessageFlags.Ephemeral });
    const emojis = await interaction.client.application.emojis.fetch();
    
    // Show user profile
    if (target) {
        const member = await interaction.guild.members.fetch(target.id);
        const timestamp = member.joinedTimestamp ? Math.floor(member.joinedTimestamp / 1000) : null;
        const attachment = new AttachmentBuilder(await drawBanner(member), { name: "banner.png" });
        // Use the target role ids to find the matching achievements
        const achievements = await Achievements.findAll({
            where: {
                guildId: interaction.guild.id,
                roleId: { [Op.in]: [...member.roles.cache.keys()] },
            },
            order: [["createdAt", "ASC"]],
        });
        // Convert achievements into emojis, grouped in rows of 12
        const formatted = achievements.map((a, i) => `${i % 12 === 0 ? `${i ? "\n" : ""}# ` : ""}${emojis.get(a.emojiId)}`).join("");

        // Display the profile card
        const component = (
            <Container>
                <MediaGallery>
                    <MediaGalleryItem url="attachment://banner.png"/>
                </MediaGallery>
                <TextDisplay content={`## ${member.displayName}`} />
                <Separator spacing={SeparatorSpacingSize.Small} divider />
                <TextDisplay content="Succès obtenus" />
                <TextDisplay content={ formatted || `-# Aucun succès pour le moment` } />
                <Separator spacing={SeparatorSpacingSize.Small} divider />
                <TextDisplay content={`-# Membre depuis <t:${timestamp}:D>`} />
            </Container>
        )
        await interaction.editReply({ components: [component], files: [attachment], flags: MessageFlags.IsComponentsV2 });
    } 
    // Show guild achievements (if no user was provided)
    else {
        // Format and group the achievements by attribution method
        const achievements = await Achievements.findAll({ where: { guildId: interaction.guild.id } });
        const grouped: Record<'mod' | 'self' | 'user', string[]> = { mod: [], self: [], user: [] };
        achievements.forEach(a => grouped[a.attribution].push(`\n${emojis.get(a.emojiId)} ${a.title} \n-# ${a.description}\n`));

        // Display the list of server achievements
        const component = (
            <Container>
                <TextDisplay content="## Succès disponibles sur ce serveur" />
                <TextDisplay content={`### Succès personnels`} />
                <TextDisplay content={ grouped.self.join('') || `-# Aucun succès pour le moment` } />
                <Separator spacing={SeparatorSpacingSize.Small}/>
                <TextDisplay content={`### Succès décernés`} />
                <TextDisplay content={ grouped.user.join('') || `-# Aucun succès pour le moment` } />
                <Separator spacing={SeparatorSpacingSize.Small}/>
                <TextDisplay content={`### Succès d'événements`} />
                <TextDisplay content={ grouped.mod.join('') || `-# Aucun succès pour le moment` } />
            </Container>
        )
        await interaction.editReply({ components: [component], flags: MessageFlags.IsComponentsV2 });
    }
}

async function drawBanner(member: GuildMember) {
    const avatarRadius = 40;
    const avatarBorder = 6;
    const avatarX = avatarRadius + avatarBorder + 10;
    const avatarY = avatarRadius + avatarBorder + 10;

    const canvas = Canvas.createCanvas(400, avatarY + avatarRadius);
    const context = canvas.getContext("2d");

    // Banner
    context.fillStyle = member.user.hexAccentColor ?? "#7289DA"; //FIXME: color not loaded if not fetched
    context.fillRect(0, 0, canvas.width, 60);

    // Border
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.arc(avatarX, avatarY, avatarRadius + avatarBorder, 0, Math.PI * 2);
    context.fill();
    context.globalCompositeOperation = "source-over";

    // Avatar
    const avatarUrl = member.displayAvatarURL({ size:128, extension: "png" });
    const avatar = await Canvas.loadImage(avatarUrl);
    context.beginPath();
    context.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
    context.closePath();
    context.clip();
    context.drawImage(avatar, avatarX - avatarRadius, avatarY - avatarRadius, avatarRadius * 2, avatarRadius * 2);

    return canvas.encode("png");
}