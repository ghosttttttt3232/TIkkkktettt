const { ActivityType } = require('discord.js');

module.exports = {
    name: 'ready',
    once: true,
    async execute(client) {
        console.log(`[READY] Logged in as ${client.user.tag}`);

        try {
            // Initialize counters
            client.ticketCount = 0;

            // Count existing tickets if any
            client.guilds.cache.forEach(guild => {
                const ticketChannels = guild.channels.cache.filter(channel => 
                    channel.name.startsWith('ticket-')
                );
                client.ticketCount += ticketChannels.size;
            });

            console.log(`[INFO] Found ${client.ticketCount} existing ticket channels`);

            // Create transcripts directory
            const fs = require('fs');
            const path = require('path');
            const transcriptsDir = path.join(__dirname, '..', 'transcripts');

            if (!fs.existsSync(transcriptsDir)) {
                fs.mkdirSync(transcriptsDir, { recursive: true });
                console.log('[INFO] Created transcripts directory');
            }

            // Start inactivity checker
            const { startInactivityChecker } = require('../utils/inactivityChecker');
            startInactivityChecker(client, 30); // Check every 30 minutes

            // Set up rotating status
            let statusIndex = 0;

            async function updateStatus() {
                if (!client.config.statusMessages || client.config.statusMessages.length === 0) {
                    client.user.setActivity('with tickets', { type: ActivityType.Playing });
                    return;
                }

                const status = client.config.statusMessages[statusIndex];

                // Handle dynamic content in status
                let message = status.message;

                // Replace placeholders with actual values
                message = message.replace('{tickets}', client.ticketCount.toString());
                message = message.replace('{members}', client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0).toString());

                // Get message count for specific channel
                const targetChannel = client.channels.cache.get('1358811812983738408');
                let messageCount = 0;

                if (targetChannel) {
                    try {
                        const messages = await targetChannel.messages.fetch({ limit: 100 });
                        messageCount = messages.size;
                    } catch (error) {
                        console.error('Error fetching messages:', error);
                    }
                }

                // Set the activity based on type
                let activityType = ActivityType.Playing;

                switch (status.type) {
                    case 'Watching':
                        activityType = ActivityType.Watching;
                        break;
                    case 'Listening':
                        activityType = ActivityType.Listening;
                        break;
                    case 'Competing':
                        activityType = ActivityType.Competing;
                        break;
                    case 'Streaming':
                        activityType = ActivityType.Streaming;
                        break;
                    default:
                        activityType = ActivityType.Playing;
                }

                // Add message count to status
                const statusMessage = `${message} | Messages: ${messageCount}`;
                client.user.setActivity(statusMessage, { type: activityType });

                // Move to next status
                statusIndex = (statusIndex + 1) % client.config.statusMessages.length;
            }

            // Update status immediately and then every 30 seconds
            updateStatus();
            setInterval(updateStatus, 30000);

            // Clean up orphaned ticket data every hour
            setInterval(() => {
                const { cleanupTicketData } = require('../utils/ticketUtils');
                client.guilds.cache.forEach(guild => {
                    cleanupTicketData(client, guild);
                });
            }, 60 * 60 * 1000); // Every hour

            console.log('[INFO] Bot is fully operational!');
        } catch (error) {
            console.error('[ERROR] Error in ready event:', error);
        }
    }
};