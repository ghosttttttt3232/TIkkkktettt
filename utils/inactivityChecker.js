
const { EmbedBuilder } = require('discord.js');
const { createTranscript, sendTranscript } = require('./transcriptUtils');

/**
 * Checks for inactive tickets and closes them automatically
 * @param {Client} client - The Discord client
 */
async function checkInactiveTickets(client) {
    try {
        console.log('[INACTIVITY] Checking for inactive tickets...');
        
        for (const guild of client.guilds.cache.values()) {
            // Find all ticket channels
            const ticketChannels = guild.channels.cache.filter(channel => 
                channel.name.startsWith('ticket-') && 
                channel.type === 0 // Text channel
            );

            for (const [channelId, channel] of ticketChannels) {
                try {
                    // Get the last message in the channel
                    const messages = await channel.messages.fetch({ limit: 1 });
                    
                    if (messages.size === 0) continue;
                    
                    const lastMessage = messages.first();
                    const now = new Date();
                    const lastActivity = lastMessage.createdAt;
                    const timeDiff = now - lastActivity;
                    const hoursDiff = timeDiff / (1000 * 60 * 60); // Convert to hours
                    
                    // Check if inactive for more than 40 hours
                    if (hoursDiff > 40) {
                        console.log(`[INACTIVITY] Ticket ${channel.name} inactive for ${hoursDiff.toFixed(1)} hours. Closing...`);
                        
                        // Get ticket data
                        const ticketData = client.ticketData?.get(channelId);
                        let opener;
                        let category = { label: 'Unknown', emoji: '❓', color: '#8A2BE2' };
                        
                        if (ticketData) {
                            opener = await client.users.fetch(ticketData.openerID).catch(() => null);
                            category = ticketData.category;
                        } else {
                            // Try to extract username from channel name
                            const usernameMatch = channel.name.match(/ticket-(.+)/);
                            if (usernameMatch && usernameMatch[1]) {
                                const username = usernameMatch[1];
                                const possibleOpeners = await guild.members.fetch()
                                    .then(members => members.filter(m => m.user.username.toLowerCase() === username.toLowerCase()))
                                    .catch(() => null);
                                
                                if (possibleOpeners && possibleOpeners.size > 0) {
                                    opener = possibleOpeners.first().user;
                                }
                            }
                        }
                        
                        // Send closure notification
                        const closureEmbed = new EmbedBuilder()
                            .setTitle('🔒 Ticket Closed - Inactivity')
                            .setDescription('This ticket has been automatically closed due to inactivity (no messages for over 40 hours).')
                            .setColor('#FF0000')
                            .addFields(
                                { name: 'Reason', value: 'Inattività (Inactivity)', inline: true },
                                { name: 'Last Activity', value: `<t:${Math.floor(lastActivity.getTime() / 1000)}:R>`, inline: true }
                            )
                            .setTimestamp()
                            .setFooter({ text: 'Auto-closure System - Easy Services' });
                        
                        await channel.send({ embeds: [closureEmbed] });
                        
                        // Generate and send transcript
                        if (opener) {
                            try {
                                const transcriptData = await createTranscript(
                                    channel,
                                    client.user,
                                    'Inattività (Inactivity)',
                                    category,
                                    opener
                                );
                                
                                if (transcriptData) {
                                    await sendTranscript(
                                        client,
                                        opener,
                                        transcriptData,
                                        channel,
                                        client.user,
                                        'Inattività (Inactivity)',
                                        category
                                    );
                                    
                                    await channel.send({
                                        content: 'Transcript generated and sent due to auto-closure.'
                                    });
                                }
                            } catch (error) {
                                console.error('[INACTIVITY] Error generating transcript:', error);
                            }
                        }
                        
                        // Remove from ticket data
                        if (client.ticketData) {
                            client.ticketData.delete(channelId);
                        }
                        
                        // Update ticket count
                        if (client.ticketCount > 0) {
                            client.ticketCount--;
                        }
                        
                        // Wait 5 seconds then delete the channel
                        setTimeout(async () => {
                            try {
                                await channel.delete('Auto-closure due to inactivity');
                                console.log(`[INACTIVITY] Successfully deleted inactive ticket: ${channel.name}`);
                            } catch (error) {
                                console.error(`[INACTIVITY] Error deleting channel ${channel.name}:`, error);
                            }
                        }, 5000);
                    }
                } catch (error) {
                    console.error(`[INACTIVITY] Error checking channel ${channel.name}:`, error);
                }
            }
        }
    } catch (error) {
        console.error('[INACTIVITY] Error in checkInactiveTickets:', error);
    }
}

/**
 * Starts the inactivity checker with a specified interval
 * @param {Client} client - The Discord client
 * @param {number} intervalMinutes - Check interval in minutes (default: 30)
 */
function startInactivityChecker(client, intervalMinutes = 30) {
    console.log(`[INACTIVITY] Starting inactivity checker (checking every ${intervalMinutes} minutes)`);
    
    // Run immediately
    checkInactiveTickets(client);
    
    // Set up interval
    setInterval(() => {
        checkInactiveTickets(client);
    }, intervalMinutes * 60 * 1000); // Convert minutes to milliseconds
}

module.exports = {
    checkInactiveTickets,
    startInactivityChecker
};
