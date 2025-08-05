require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Create a new client instance
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ],
    partials: [Partials.Channel, Partials.Message]
});

// Import config and make it available to the client
const config = require('./config.js');
client.config = config;

// Create collections for commands
client.commands = new Collection();
client.buttons = new Collection();
client.prefixCommands = new Collection();

// Create a Map to store ticket data for transcripts
client.ticketData = new Map();

// Create a counter for tickets
client.ticketCount = 0;

// Load commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    
    // Load as slash command if it has data property
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } 
    
    // Always load into prefixCommands collection if it has execute
    if ('execute' in command) {
        // Use the filename (without .js) as the command name for prefix commands
        const commandName = file.split('.')[0].toLowerCase();
        client.prefixCommands.set(commandName, command);
    } else {
        console.log(`[WARNING] The command at ${filePath} is missing a required "execute" property.`);
    }
}

// Load event handlers
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(...args, client));
    }
}

// Load button handlers
const handlersPath = path.join(__dirname, 'handlers');
const buttonHandler = require(path.join(handlersPath, 'buttonHandler.js'));
buttonHandler.loadButtons(client);

client.on('ready', () => {
    console.log(`Logged in as ${client.user.tag}!`);
    
    // Set "Do Not Disturb" status
    client.user.setStatus('dnd');
    
    // Set bot status with ticket counter initially
    updateBotStatus(client);
    
    // Start the rotating status
    rotateStatus(client);
});

// Server ID to monitor for member count
const MONITORED_SERVER_ID = '1309199623021137940';

// Status cycle index
let statusIndex = 0;

// Function to update bot status
function updateBotStatus(client) {
    client.user.setActivity(`${client.ticketCount} Tickets`, { type: 3 }); // type: 3 is WATCHING in Discord.js v14
}

// Function to rotate between different statuses
function rotateStatus(client) {
    setInterval(() => {
        const guild = client.guilds.cache.get(MONITORED_SERVER_ID);
        
        if (statusIndex === 0) {
            // Show ticket count
            client.user.setActivity(`${client.ticketCount} Tickets`, { type: 3 }); // WATCHING
            statusIndex = 1;
        } else {
            // Show member count of specified server
            if (guild) {
                client.user.setActivity(`${guild.memberCount} Members`, { type: 3 }); // WATCHING
            } else {
                client.user.setActivity(`Members`, { type: 3 }); // Fallback if guild not found
            }
            statusIndex = 0;
        }
        
        // Always maintain DND status
        client.user.setStatus('dnd');
    }, 3000); // Rotate every 3 seconds
}

// We're now using events/messageCreate.js for command handling

// Global error handling to prevent the bot from crashing
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    console.log('🔄 Bot continues running...');
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    console.log('🔄 Bot continues running...');
});

// Handle Discord client errors
client.on('error', (error) => {
    console.error('❌ Discord Client Error:', error);
    console.log('🔄 Bot continues running...');
});

client.on('warn', (warning) => {
    console.warn('⚠️ Discord Client Warning:', warning);
});

client.on('debug', (info) => {
    // Uncomment the line below if you want to see debug info
    // console.log('🐛 Debug:', info);
});

// Login to Discord with your token
client.login(process.env.DISCORD_TOKEN).catch((error) => {
    console.error('❌ Failed to login:', error);
    console.log('🔄 Retrying login in 5 seconds...');
    setTimeout(() => {
        client.login(process.env.DISCORD_TOKEN);
    }, 5000);
});
