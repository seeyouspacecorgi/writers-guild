import type { EventHandler } from "commandkit";
import { Logger } from "commandkit/logger";
import Timers from "@/app/models/Timers";
import { runTimer } from "@/app/commands/timer";

const handler: EventHandler<"clientReady"> = async (client) => {
    // Restart on-going timers when the bot starts
    try {
        const timers = await Timers.findAll();
        await Promise.all(timers.map(timer => runTimer(client, timer)));
        Logger.info(`${timers.length} timers restarted.`)
    } catch (error) { 
        Logger.error(`Timer restart failed: ${error}`) 
    }
};

export default handler;