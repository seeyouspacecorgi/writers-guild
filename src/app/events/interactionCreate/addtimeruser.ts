import type { EventHandler } from "commandkit";
import { MessageFlags } from "discord.js";
import Timers from "@/app/models/Timers";
import BotError from "@/app/utils/error";

const handler: EventHandler<"interactionCreate"> = async (interaction) => {
    if (!interaction.isButton() || interaction.customId !== "timer-notify") return;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
        // Find if there's a valid timer
        const timer = await Timers.findOne({ where: { replyId: interaction.message.id } });
        if (!timer) throw new BotError(`This timer already ran out.`);

        // Toggle user from the timer notification list
        if (timer.notifyIds.includes(interaction.user.id)) {
            await timer.update({ notifyIds: timer.notifyIds.filter(userId => userId !== interaction.user.id) });
            await interaction.editReply(`D’accord, tu ne recevras pas de rappel pour ce minuteur.`);
        } else {
            await timer.update({ notifyIds: [...timer.notifyIds, interaction.user.id] });
            await interaction.editReply(`C’est noté, je te préviendrai quand le minuteur sera terminé.`);
        }

    } catch (error) {
        console.error("Failed to add user to timer notifications:", error);
        await interaction.editReply("❌ I couldn’t update your reminder for this timer.");
    }
};

export default handler;