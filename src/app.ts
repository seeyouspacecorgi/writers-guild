import { Client } from "discord.js";

const client = new Client({ intents: ["Guilds", "GuildMembers", "GuildExpressions"] });

export default client;