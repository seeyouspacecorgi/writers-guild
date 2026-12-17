import { type ChatInputCommand, type CommandData, Container, MediaGallery, MediaGalleryItem, TextDisplay } from "commandkit";
import { ApplicationCommandOptionType, AttachmentBuilder, MessageFlags } from "discord.js";
import { type TrackbearData, getLeaderboard, formatCount } from "@/app/utils/trackbear";
import Canvas from '@napi-rs/canvas';
import Leaderboards from "@/app/models/Leaderboards";
import BotError from "@/app/utils/error";

export const command: CommandData = {
    name: "leaderboard",
    description: "Display the leaderboard on Trackbear",
    description_localizations: { fr: "Affiche le panneau des scores sur Trackbear" },
    options: [{
        name: "public",
        description: "Show to everyone",
        description_localizations: { fr: "Afficher pour tout le monde" },
        type: ApplicationCommandOptionType.Boolean,
        required: false
    }]
}

export const chatInput: ChatInputCommand = async ({ interaction }) => {
    const isPublic = interaction.options.getBoolean("public");
    await interaction.deferReply({ flags: isPublic ? undefined : MessageFlags.Ephemeral });

    try {
        // Retrieve the leaderboard uuid from the database
        if (!interaction.guildId) throw new BotError(`Sorry, this command only works inside a server.`);
        const guildLeaderboard = await Leaderboards.findByPk(interaction.guildId);
        if (!guildLeaderboard) throw new BotError(`There’s no default leaderboard for this server yet.`);

        // Retrieve the data from Trackbear API
        const data = await getLeaderboard(guildLeaderboard.leaderboardId);

        // Display the results
        const attachment = new AttachmentBuilder(await drawScores(data), { name: "leaderboard.png" });
        const components = (
            <Container>
                <MediaGallery>
                    <MediaGalleryItem url="attachment://leaderboard.png"/>
                </MediaGallery>
                <TextDisplay content={`-# [Voir le classement sur Trackbear](https://trackbear.app/leaderboards/${guildLeaderboard.leaderboardId})`} />
            </Container>
        )
        await interaction.editReply({ components: [components], files: [attachment], flags: MessageFlags.IsComponentsV2 });

    } catch (error) {
        await interaction.deleteReply();
        if (error instanceof BotError) {
            console.error("Leaderboard creation error.", error.originalError);
            await interaction.followUp({ content:`❌ ${error.message}`, flags: MessageFlags.Ephemeral });
        } else {
            console.error(error);
            await interaction.followUp({ content:`❌ Sorry, I can't display the leaderboard right now.`, flags: MessageFlags.Ephemeral });
        }
    }
}

async function drawScores({ leaderboard, participants: _participants }: TrackbearData) {
    const colors = {
        text: "#dbdee1",
        subtext: "#949ba4",
        accent: "#5865f2",
        track: "#1e1f2266",
        chart: { // custom colors to match the server, trackbear default values are commented out
            red:     "#d96b6b", // "#ef4444"
            orange:  "#d9824a", // "#f97316"
            amber:   "#d9a84a", // "#f59e0b"
            yellow:  "#d9b94a", // "#eab308"
            lime:    "#8cbf5a", // "#84cc16"
            green:   "#5abf8c", // "#22c55e"
            teal:    "#4aa699", // "#14b8a6"
            cyan:    "#4aa6bf", // "#06b6d4"
            sky:     "#5aa6d9", // "#0ea5e9"
            blue:    "#5a8cd9", // "#3b82f6"
            violet:  "#7a70d9", // "#8b5cf6"
            purple:  "#a070d9", // "#a855f7"
            fuschia: "#c070c0", // "#d946ef"
            pink:    "#d970a6", // "#ec4899"
            rose:    "#d97084", // "#f43f5e"
            grey:    "#9999aa", // "#6b7280"
        }
    }
    const fontF = "'gg sans Medium', 'Segoe UI Emoji'"; // local fonts
    const fontS = 20;
    const gap = 16;
    const avatarR = 24;
    const barH = 8;
    const barM = (avatarR - barH) / 2;
    const headerH = fontS*4.5 + gap*3; 

    // Format dates
    const start = Date.parse(leaderboard.startDate ?? "");
    const end = Date.parse(leaderboard.endDate ?? "");
    const now = Date.now();
    const par = start < now && now < end ? (now - start) / (end - start) : null;
    const dateFormat = (timestamp: number) => new Date(timestamp).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })
    const dateText = [start, end].filter(Number.isFinite).map(dateFormat).join(" → ");
    
    // Preload images and precalculate canvas
    let canvasH = headerH, colorIndex = 0;
    const participants = await Promise.all(_participants.map(async participant => {
        // Get the measures to display the progress bars
        const measures = leaderboard.individualGoalMode && participant.goal ? [participant.goal.measure].filter(Boolean) : leaderboard.measures.filter(m => m in participant.totals);
        // Convert colors to hex or assign a default color
        const colorHex = colors.chart[participant.color as keyof typeof colors.chart] ?? Object.values(colors.chart)[colorIndex++ % Object.values(colors.chart).length];
        // Preload avatar images
        const avatarImg = participant.avatarUrl ? await Canvas.loadImage(participant.avatarUrl).catch(() => null) : null;
        // Precalculate the canvas height
        canvasH += Math.max(avatarR*2, avatarR + measures.length * (fontS + barH + barM*2) - fontS) + gap;
        return {...participant, measures, colorHex, avatarImg }
    }));
    if (leaderboard.fundraiserMode) canvasH += leaderboard.measures.length * (fontS + barH + barM*2) + gap*2;

    // Create canvas
    const canvas = Canvas.createCanvas(750, canvasH);
    const context = canvas.getContext("2d");

    // Header
    context.fillStyle = colors.text;
    context.textAlign = "center";
    context.font = `${fontS*1.5}px ${fontF}`;
    context.fillText(leaderboard.title, canvas.width/2, fontS*3+gap);
    context.font = `${fontS}px ${fontF}`;
    context.fillText(`🐻‍❄️ Trackbear Leaderboard`, canvas.width/2, fontS);
    context.fillStyle = colors.subtext;
    context.fillText(dateText, canvas.width/2, fontS*4.5+gap);
    let y = headerH;
    
    // Fundraiser progress
    if (leaderboard.fundraiserMode) {
        context.fillStyle = colors.text;
        context.textAlign = "left";
        context.fillText(`Fundraiser Progress`, 0, y+fontS);
        context.textAlign = "right";
        for (const measure of leaderboard.measures) {
            const goal = leaderboard?.goal?.[measure];
            if (!goal || goal <= 0) continue;

            // Calculate total
            const gradient = context.createLinearGradient(0, 0, canvas.width, 0);
            const total = participants.reduce((total, participant) => {
                const count = participant.totals[measure] ?? 0;
                gradient.addColorStop(total/goal, participant.colorHex);
                gradient.addColorStop((total+count)/goal, participant.colorHex);
                return total + count;
            }, 0)

            // Track
            context.fillStyle = colors.track;
            context.beginPath();
            context.roundRect(0, y+fontS+barM, canvas.width, barH, barH);
            context.fill();
            context.fillStyle = gradient;
            context.beginPath();
            context.roundRect(0, y+fontS+barM, canvas.width*(total/goal), barH, barH);
            context.fill();

            // Label
            const countText = formatCount(measure, total, true).replace("+","");
            const goalText = formatCount(measure, goal);
            context.fillStyle = colors.text;
            context.fillText(`${countText} / ${goalText}`, canvas.width, y+fontS);

            // Par line
            if (!par) continue;
            context.fillStyle = colors.text;
            context.fillRect(canvas.width*par-1, y+fontS+barM-1, 2, barH+2);

            y += fontS + barH + barM*2;
        }
        y += gap*2;
    }

    // Individual progress
    for (const participant of participants) {
        let x = avatarR*2 + gap/2;

        // Avatar
        context.fillStyle = participant.colorHex;
        context.beginPath();
        context.arc(avatarR, y+avatarR, avatarR, 0, Math.PI*2);
        context.fill();
        if (participant.avatarImg) {
            context.save();
            context.clip();
            context.drawImage(participant.avatarImg, 0, y, avatarR*2, avatarR*2);
            context.restore();
        }
        
        // Username
        context.fillStyle = `color-mix(in oklch, ${participant.colorHex}, ${colors.text} 60%)`;
        context.textAlign = "left";
        context.fillText(participant.displayName, x, y+avatarR);

        // Progress
        context.textAlign = "right";
        for (const [i, measure] of participant.measures.entries()) {
            const count = participant.totals[measure];
            const delta = participant.deltas[measure];
            const goal = leaderboard.individualGoalMode ? participant.goal?.count : leaderboard.goal?.[measure];
            const progress = goal && goal > 0 ? Math.max(0, Math.min(1, (count ?? 0) / goal)) : 0;
            const baseline = y + avatarR + i * (fontS + barH + barM*2);

            // Label
            const countText = formatCount(measure, count ?? 0);
            const deltaText = delta ? ` (${formatCount(measure, delta, true)})` : "";
            const offset = context.measureText(deltaText).width;
            context.fillStyle = colors.text;
            context.fillText(countText, canvas.width-offset, baseline);
            context.fillStyle = colors.subtext;
            context.fillText(deltaText, canvas.width, baseline);

            // Progress bar
            const gradient = context.createLinearGradient(x, 0, canvas.width-x, 0);
            gradient.addColorStop(0, participant.colorHex);
            gradient.addColorStop(1, `color-mix(in oklch, ${participant.colorHex}, ${colors.accent} 50%)`);
            context.fillStyle = colors.track;
            context.beginPath();
            context.roundRect(x, baseline+barM, canvas.width-x, barH, barH);
            context.fill();
            context.fillStyle = gradient;
            context.beginPath();
            context.roundRect(x, baseline+barM, (canvas.width-x)*progress, barH, barH);
            context.fill();

            // Par line
            if (!par || leaderboard.fundraiserMode) continue;
            context.fillStyle = colors.text;
            context.fillRect(x+(canvas.width-x)*par-1, baseline+barM-1, 2, barH+2);
        }

        y += Math.max(avatarR*2, avatarR + participant.measures.length * (fontS + barH + barM*2) - fontS) + gap;
    }
    return canvas.encode("png");
}