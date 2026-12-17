Meet Mr Wordington, a friendly Discord Bot for your creative writing server.
With commands, he can:
- create, manage and award achievements to members
- display members profiles and all available achievements on your server
- display a Trackbear leaderboard
- set up timers for sprints

## Set up
1. Copy the repository and install the dependencies.
2. Visit the [Discord Developer Portal](https://discord.com/developers/applications) to create a bot. Under "Privileged Gateway Intent" enable "Server Members Intent".
3. In the Developer Portal, go to "OAuth2 URL Generator" to create an invite for the bot.
Select scopes "bot" and "applications.commands" and the following permissions: View Channels, Send Messages, Embed Links, Attach Files, Manage Channels, and Manage Roles.
Finally open the generated url to invite the bot to a server.
4. Copy the file `.env.example` to `.env.development` and set:
   - `DISCORD_TOKEN`: the bot token from the Developer Portal
   - `TRACKBEAR_TOKEN`: an API token from [Trackbear](https://trackbear.app/account/api-keys)
   - `TRACKBEAR_AGENT`: a [Trackbear API user-agent identifier](https://help.trackbear.app/api/authentication)
5. Run `npm run syncDB` to create the SQLite database.
6. Run `npm run dev` to start the bot.

## Features
### Achievements
The achievement system relies on vanity roles and custom emojis. The database keeps track of which achievements exists on a given server. Members can display profile cards with achievement badges by using a command.

##### Known limitations
- Achievements can only be awarded with commands.

### Leaderboards
Each server can set a default leaderboard, which is registered in the database. Members can consult it at any time with a command that will fetch the data from Trackbear API and display everyone's progress as an image.

##### Known limitations
- Read-only by design. The bot only displays the leaderboard results, it never edits data.
- No caching. Each command is a call to the Trackbear API.
- Non-optimized canvas rendering. The layout may break or be slow to render if a leaderboard has many participants.
- No synchronisation between Discord members ids and Trackbear users ids.

### Timers
Members can start a timer, or join an existing one, and get notified when the timer runs out. Timers are saved to the database to be resumed in case the bot restarts.

##### Known limitations
- Single try. If a timer fails to notify the users, it dies silently.
- No dedicated channel. Timers can be used in all text channels.