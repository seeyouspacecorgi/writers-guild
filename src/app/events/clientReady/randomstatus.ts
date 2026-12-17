import type { EventHandler } from "commandkit";
import { ActivityType } from "discord.js";

const activities = [
    "Parcourt les salons à la recherche d’inspiration",
    "Relit son manuel d’utilisation",
    "Se repose entre deux notifications",
    "Relit les anciens messages avec nostalgie",
    "Erre dans les rayonnages des archives du serveur",
    "Note les exploits des membres dans son registre",
    "Met à jour sa liste de succès"
]

const handler: EventHandler<"clientReady"> = async (client) => {

    function setRandomActivity() {
        const activity = activities[Math.floor(Math.random() * activities.length)]!;
        client.user.setActivity(activity, { type: ActivityType.Custom });
    }

    // Set activity now and refresh every 20 minutes
    setRandomActivity();
    setInterval(setRandomActivity, 20 * 60 * 1000);
};

export default handler;