const { PermissionsBitField } = require('discord.js');
const config = require('../config.js');

module.exports = {
    name: 'messageCreate',
    async execute(message, client) {
        try {
        // Update status if message is in target channel
        if (message.channel.id === '1358811812983738408') {
            try {
                const messages = await message.channel.messages.fetch({ limit: 100 });
                const statusMessage = `${client.user.presence.activities[0]?.name.split('|')[0]} | Messages: ${messages.size}`;
                client.user.setActivity(statusMessage, { type: client.user.presence.activities[0]?.type });
            } catch (error) {
                console.error('Error updating message count:', error);
            }
        }
        
        // Check if message is in a ticket channel and user is the ticket opener
        if (message.channel.name.startsWith('ticket-') && !message.author.bot) {
            const ticketData = client.ticketData?.get(message.channel.id);
            
            if (ticketData && message.author.id === ticketData.openerID) {
                // Check if user is staff before checking mentions
                const staffRoleId = config.staffRoleId;
                const authorIsStaff = message.member.roles.cache.has(staffRoleId) ||
                    message.member.roles.cache.some(role => 
                        role.name.toLowerCase().includes('staff') || 
                        role.name.toLowerCase().includes('mod') || 
                        role.name.toLowerCase().includes('admin')
                    );
                
                // Only check mentions if the author is NOT staff
                if (!authorIsStaff) {
                    const mentionedMembers = message.mentions.members;
                    
                    if (mentionedMembers && mentionedMembers.size > 0) {
                        // Check if any mentioned member has staff role
                        const mentionedStaff = mentionedMembers.filter(member => 
                            member.roles.cache.has(staffRoleId) ||
                            member.roles.cache.some(role => 
                                role.name.toLowerCase().includes('staff') || 
                                role.name.toLowerCase().includes('mod') || 
                                role.name.toLowerCase().includes('admin')
                            )
                        );
                        
                        if (mentionedStaff.size > 0) {
                            // Delete the message
                            try {
                                await message.delete();
                                
                                // Send private message to user
                                await message.author.send('Non taggare lo staff. Aspetta che ti rispondano.')
                                    .catch(error => {
                                        console.error('Error sending DM to user:', error);
                                        // If DM fails, send ephemeral message in channel
                                        message.channel.send(`${message.author}, non taggare lo staff. Aspetta che ti rispondano.`)
                                            .then(msg => {
                                                setTimeout(() => msg.delete().catch(console.error), 5000);
                                            })
                                            .catch(console.error);
                                    });
                                
                                return; // Exit early since we deleted the message
                            } catch (error) {
                                console.error('Error deleting message with staff mention:', error);
                            }
                        }
                    }
                }
                
                // Check if this is the first message from the opener (excluding the welcome message)
                const messages = await message.channel.messages.fetch({ limit: 50 });
                const openerMessages = messages.filter(msg => 
                    msg.author.id === ticketData.openerID && 
                    msg.id !== message.id // Exclude the current message
                );
                
                // If this is the first message from the opener
                if (openerMessages.size === 0) {
                    // Initialize the set to track responded tickets if it doesn't exist
                    if (!client.respondedTickets) {
                        client.respondedTickets = new Set();
                    }
                    
                    // Check if we haven't already responded to this ticket
                    if (!client.respondedTickets.has(message.channel.id)) {
                        // Mark this ticket as responded to
                        client.respondedTickets.add(message.channel.id);
                        
                        // Send the automatic response
                        setTimeout(async () => {
                            try {
                                await message.channel.send('__ <:staff:1384860029173104712> Un membro dello Staff ti risponderà al più presto possibile__');
                            } catch (error) {
                                console.error('Error sending auto-response:', error);
                            }
                        }, 1000); // Small delay to ensure message order
                    }
                }
            }
        }
        
        // Ignore bot messages and non-text channels
        if (message.author.bot || !message.guild) return;
        
        // Check if the message starts with the prefix
        const prefix = config.prefix || '!';
        
        if (!message.content.startsWith(prefix)) return;
        
        // Split into command and arguments
        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();
        
        // Find the command
        const command = client.prefixCommands.get(commandName);
        
        if (!command) return;
        
        // Execute the command
        try {
            await command.execute(message, args, client);
        } catch (error) {
            console.error(`Error executing command ${commandName}:`, error);
            await message.reply({ content: 'There was an error trying to execute that command!', ephemeral: true }).catch(console.error);
        }
        } catch (error) {
            console.error('❌ Error in message handler:', error);
            console.log('🔄 Bot continues running...');
        }
    }
};
