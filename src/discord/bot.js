require("dotenv").config();
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;
const guildId = process.env.DISCORD_GUILD_ID;
const apiBase = (process.env.LAWIN_API_URL || "http://127.0.0.1:3551").replace(/\/$/, "");
const adminToken = process.env.LAWIN_ADMIN_TOKEN;

if (!token || !clientId || !adminToken) {
    console.error("Set DISCORD_TOKEN, DISCORD_CLIENT_ID and LAWIN_ADMIN_TOKEN in .env");
    process.exit(1);
}

const commands = [
    new SlashCommandBuilder().setName("server").setDescription("Show LawinServer status"),
    new SlashCommandBuilder().setName("bots").setDescription("Configure gameserver AI bot settings")
        .addSubcommand(s => s.setName("status").setDescription("Show configured bot settings"))
        .addSubcommand(s => s.setName("set").setDescription("Set bot count and difficulty")
            .addBooleanOption(o => o.setName("enabled").setDescription("Enable bot requests").setRequired(true))
            .addIntegerOption(o => o.setName("count").setDescription("Requested bots (0-100)").setMinValue(0).setMaxValue(100).setRequired(true))
            .addStringOption(o => o.setName("difficulty").setDescription("AI difficulty").setRequired(true)
                .addChoices({ name: "Easy", value: "easy" }, { name: "Normal", value: "normal" }, { name: "Hard", value: "hard" })))
].map(c => c.toJSON());

async function api(path, options = {}) {
    const response = await fetch(apiBase + path, {
        ...options,
        headers: { "Authorization": `Bearer ${adminToken}`, "Content-Type": "application/json", ...(options.headers || {}) }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Backend returned HTTP ${response.status}`);
    return body;
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.once("ready", () => console.log(`Discord bot online as ${client.user.tag}`));
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ content: "Administrator permission required.", ephemeral: true });
    }
    await interaction.deferReply({ ephemeral: true });
    try {
        if (interaction.commandName === "server") {
            const s = await api("/api/admin/status");
            return interaction.editReply(`LawinServer: **${s.status}**\\nUptime: **${s.uptimeSeconds}s**\\nTarget: **Fortnite ${s.versionTarget}**`);
        }
        if (interaction.commandName === "bots") {
            if (interaction.options.getSubcommand() === "status") {
                const b = await api("/api/admin/bots");
                return interaction.editReply(`Enabled: **${b.enabled}** | Requested: **${b.count}** | Difficulty: **${b.difficulty}**`);
            }
            const result = await api("/api/admin/bots", {
                method: "PUT",
                body: JSON.stringify({
                    enabled: interaction.options.getBoolean("enabled"),
                    count: interaction.options.getInteger("count"),
                    difficulty: interaction.options.getString("difficulty")
                })
            });
            return interaction.editReply(`Bot settings saved: enabled=${result.enabled}, count=${result.count}, difficulty=${result.difficulty}.\\n${result.note}`);
        }
    } catch (error) {
        return interaction.editReply(`Error: ${error.message}`);
    }
});

(async () => {
    const rest = new REST({ version: "10" }).setToken(token);
    if (guildId) await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
    else await rest.put(Routes.applicationCommands(clientId), { body: commands });
    await client.login(token);
})().catch(error => { console.error("Discord startup failed:", error); process.exit(1); });
