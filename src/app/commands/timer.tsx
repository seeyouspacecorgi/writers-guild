import { type CommandData, type ChatInputCommand, type Client, Button, Container, Section, TextDisplay } from "commandkit";
import { ApplicationCommandOptionType, MessageFlags, ButtonStyle, PermissionFlagsBits } from "discord.js";
import { formatDuration, parseDuration } from "duration-i18n";
import { setTimeout } from "timers/promises";
import Timers from '@/app/models/Timers';
import BotError from '@/app/utils/error';

export const command: CommandData = {
    name: "timer",
    description: "Set a timer and get a reminder when it’s up",
    description_localizations: { fr: "Lance un minuteur et reçois un rappel quand il est terminé" },
    options: [{
        name: "duration",
        description: "How long should the timer run? (e.g. 25m, 1h)",
        description_localizations: { fr: "Combien de temps doit durer le minuteur ? (ex. : 25 min, 1 h)" },
        type: ApplicationCommandOptionType.String,
        required: true
    }]
}

export const chatInput: ChatInputCommand = async ({ interaction }) => {
    await interaction.deferReply({ });

    try {
        // Check if the bot has access to the channel
        if (!interaction.appPermissions.has(PermissionFlagsBits.ViewChannel)) throw new BotError(`Sorry, I’m not allowed to post a reminder in this channel.`)

        // Parse the timer duration
        const duration = parseDuration(interaction.options.getString("duration", true));
        if (!Number.isFinite(duration) || duration < 0) throw new BotError(`This duration doesn’t look right. Try something like 25m or 1h.`);
       
        const expiresAt = new Date(Date.now() + duration);
        const timestamp = Math.floor(expiresAt.getTime() / 1000);

        // Reply with a message
        const component = (
            <Container>
                <Section>
                    <TextDisplay content={`:clock4: C’est parti pour ${formatDuration(duration)} de concentration. \nJe te fais signe <t:${timestamp}:R>.`} />
                    <Button customId="timer-notify" style={ButtonStyle.Secondary}>M’avertir</Button>
                </Section>
            </Container>
        )
        await interaction.editReply({ components: [component], flags: MessageFlags.IsComponentsV2 });

        // Add the timer to the database
        const { id: replyId } = await interaction.fetchReply();
        const { guildId, channelId } = interaction;
        const userId = interaction.user.id;
        const timer = await Timers.create({ guildId, channelId, replyId, userId, notifyIds: [userId], duration, expiresAt });

        // Start the countdown
        await runTimer(interaction.client, timer);
        
    } catch (error) {
        await interaction.deleteReply();
        if (error instanceof BotError) {
            console.error("Timer creation error.", error.originalError);
            await interaction.followUp({ content:`❌ ${error.message}`, flags: MessageFlags.Ephemeral });
        } else {
            console.error(error);
            await interaction.followUp({ content:`❌ Whoops ! Something went wrong while setting up the timer`, flags: MessageFlags.Ephemeral });
        }
    }
}

export const runTimer = async (client: Client, timer: InstanceType<typeof Timers>) => {
    const limit = 60 * 1000; // 60s
    const duration = timer.expiresAt.getTime() - Date.now();

    // Delete timer if it expired
    if (duration < -limit) {
        try {
            await timer.destroy();
            console.info(`Removed expired timer for guild ${timer.guildId}, expired at ${timer.expiresAt.toISOString()}`);
        } catch (error) { 
            console.error(`Failed to remove expired timer for guild ${timer.guildId}, expired at ${timer.expiresAt.toISOString()}:`, error);
        }
        return;
    }

    // Notify members when the timer runs out
    try {
        await setTimeout(Math.max(0, duration));
        // Refresh timer data
        await timer.reload();

        // Notify the end of the timer
        const channel = await client.channels.fetch(timer.channelId);
        if (!channel?.isSendable()) throw new Error("Timer channel is unavailable");

        const mentions = timer.notifyIds.map(userId => `<@${userId}>`).join(" ");
        const componentNotification = (
            <Container>
                <TextDisplay content={`:clock4: C’est terminé ${mentions}. Ces ${formatDuration(timer.duration)} ont filé sans qu’on s’en rende compte.\n Prêt pour un nouveau sprint ?`} />
            </Container>
        )
        await channel.send({ components: [componentNotification], flags: MessageFlags.IsComponentsV2, allowedMentions: { users: timer.notifyIds } });

        // Remove timer from the database
        await timer.destroy();

        // Edit the initial message
        const message = await channel.messages.fetch(timer.replyId);
        const componentReply = (
            <Container>
                <TextDisplay content={`:clock4: C’est parti pour ${formatDuration(timer.duration)} de concentration. `} />
            </Container>
        )
        await message.edit({ components: [componentReply], flags: MessageFlags.IsComponentsV2 });

    } catch (error) {
        console.error(`Timer failed to notify for guild ${timer.guildId}, expired at ${timer.expiresAt.toISOString()}:`, error);
    }
}