import Achievements from "@/app/models/Achievements";
import Leaderboards from "@/app/models/Leaderboards";
import Timers from "@/app/models/Timers";

try {
    await Achievements.sync();
    console.log("Database achievements model updated.");
    await Leaderboards.sync();
    console.log("Database leaderboards model updated.");
    await Timers.sync();
    console.log("Database timers model updated.");
} catch (error) {
    console.log("[WARNING] Database not synced");
}