const { 
    ChannelType, 
    PermissionFlagsBits, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle 
} = require('discord.js');
const config = require('../config.js');

/**
 * Creates a ticket channel for the user with the specified category
 * @param {Guild} guild - The Discord guild
 * @param {User} user - The user creating the ticket
 * @param {Object} category - The ticket category configuration
 * @param {Object} [customData] - Optional custom data for the ticket (product, paymentMethod, etc.)
 * @returns {TextChannel|null} - The created ticket channel or null if failed
 */
async function createTicket(guild, user, category, customData = null) {
    try {
        // Find the corresponding Discord category
        const discordCategory = guild.channels.cache.find(
            c => c.type === ChannelType.GuildCategory && 
            c.name.toLowerCase() === category.label.toLowerCase()
        );

        // If the category doesn't exist, create it
        let parentChannel = discordCategory;
        if (!parentChannel) {
            try {
                parentChannel = await guild.channels.create({
                    name: category.label,
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: [
                        {
                            id: guild.roles.everyone.id,
                            deny: [PermissionFlagsBits.ViewChannel]
                        },
                        {
                            id: guild.client.user.id,
                            allow: [
                                PermissionFlagsBits.ViewChannel,
                                PermissionFlagsBits.SendMessages,
                                PermissionFlagsBits.ManageChannels
                            ]
                        }
                    ]
                });
                console.log(`Created new category: ${category.label}`);
            } catch (error) {
                console.error('Error creating category:', error);
                return null;
            }
        }

        // Check if user already has open tickets by checking stored ticket data
        let existingTicketChannel = null;

        // First check using stored ticket data
        if (guild.client.ticketData) {
            for (const [channelId, ticketData] of guild.client.ticketData.entries()) {
                if (ticketData.openerID === user.id) {
                    // Verify the channel still exists
                    const channel = guild.channels.cache.get(channelId);
                    if (channel && !channel.deleted) {
                        existingTicketChannel = channel;
                        break;
                    } else {
                        // Clean up invalid ticket data
                        guild.client.ticketData.delete(channelId);
                    }
                }
            }
        }

        // Fallback: check by channel name pattern if no stored data found
        if (!existingTicketChannel) {
            existingTicketChannel = guild.channels.cache.find(channel =>
                channel.name.startsWith(`ticket-${user.username.toLowerCase().replace(/\s+/g, '-')}`) &&
                channel.type === 0 && // Text channel
                !channel.deleted
            );
        }

        if (existingTicketChannel) {
            // Create error object with embed data for existing ticket
            const error = new Error('EXISTING_TICKET');
            error.existingTicketId = existingTicketChannel.id;
            error.guildId = guild.id;
            error.userTag = user.tag;
            throw error;
        }


        // Create the ticket channel
        const ticketChannel = await guild.channels.create({
            name: `ticket-${user.username.toLowerCase().replace(/\s+/g, '-')}`,
            type: ChannelType.GuildText,
            parent: parentChannel.id,
            permissionOverwrites: [
                {
                    id: guild.roles.everyone.id,
                    deny: [PermissionFlagsBits.ViewChannel]
                },
                {
                    id: user.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory
                    ]
                },
                {
                    id: guild.client.user.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ManageChannels,
                        PermissionFlagsBits.ReadMessageHistory
                    ]
                }
            ]
        });

        // Add staff permissions (you may need to adjust the role ID)
        const staffRoleID = config.staffRoleId || '1358804901043040327'; // Use config or fallback
        const staffRole = guild.roles.cache.get(staffRoleID);

        if (staffRole) {
            await ticketChannel.permissionOverwrites.create(staffRole, {
                ViewChannel: true,
                SendMessages: true,
                ReadMessageHistory: true
            });
        } else {
            console.log('Staff role not found with ID: ' + staffRoleID);

            // Fallback to find staff role by name if ID not found
            const fallbackStaffRole = guild.roles.cache.find(r => 
                r.name.toLowerCase().includes('staff') || r.name.toLowerCase().includes('mod') || r.name.toLowerCase().includes('admin')
            );

            if (fallbackStaffRole) {
                await ticketChannel.permissionOverwrites.create(fallbackStaffRole, {
                    ViewChannel: true,
                    SendMessages: true,
                    ReadMessageHistory: true
                });
            }
        }

        // Create welcome embed
        let welcomeEmbed;

        // Special format for Buy Tickets
        if (category.label === 'Buy' && customData) {
            const fields = [
                { name: '📦 Product', value: customData.product || 'Not specified', inline: false }
            ];

            if (customData.duration) {
                fields.push({ name: '⏰ Duration', value: customData.duration, inline: true });
            }
            if (customData.price) {
                fields.push({ name: '💰 Price', value: customData.price, inline: true });
            }
            if (customData.quantity) {
                fields.push({ name: '🔢 Quantity', value: customData.quantity, inline: true });
            }
            
            // Always show payment method if available in customData
            if (customData.paymentMethod) {
                fields.push({ name: '💳 Payment Method', value: customData.paymentMethod, inline: true });
            }

            welcomeEmbed = new EmbedBuilder()
                .setTitle(`🛒 | Purchase Ticket`)
                .setDescription(`A staff member will assist you soon.`)
                .setColor('#8A2BE2')
                .setThumbnail(config.embedThumbnail)
                .addFields(fields)
                .setTimestamp()
                .setFooter({ text: '© Easy Service. All Rights Reserved.' });
        }
        // Special format for Partner Tickets
        else if (category.label === 'Partner' && customData) {
            welcomeEmbed = new EmbedBuilder()
                .setTitle(`${category.emoji} Partner Request`)
                .setDescription(`Thanks ${user.toString()} for applying for a partnership. Our staff will review your server shortly.`)
                .setColor('#8A2BE2')
                .setThumbnail(customData.serverIcon || config.embedThumbnail)
                .addFields(
                    { name: '🏠 Server Name', value: customData.serverName || 'Unknown', inline: true },
                    { name: '👥 Member Count', value: customData.serverMemberCount ? `${customData.serverMemberCount} members` : 'Unknown', inline: true },
                    { name: '🔗 Invite Link', value: customData.serverInvite || 'Not provided', inline: false },
                    { name: 'ℹ️ Note', value: 'Our staff will evaluate your server based on activity, member count, and server quality before establishing a partnership.', inline: false }
                )
                .setTimestamp()
                .setFooter({ text: 'Partnership System - Easy Services' });
        } 
        // Special format for Support Tickets
        else if (category.label === 'Support' && customData) {
            welcomeEmbed = new EmbedBuilder()
                .setTitle(`${category.emoji} Support Request`)
                .setDescription(`Thanks ${user.toString()} for contacting our support team. Our staff will assist you shortly.`)
                .setColor('#8A2BE2')
                .setThumbnail(config.embedThumbnail)
                .addFields(
                    { name: '📝 Problem Description', value: customData.problemDescription || 'Not provided', inline: false }
                )
                .setTimestamp()
                .setFooter({ text: 'Support System - Easy Services' });
        }

        else {
            // Default format for other ticket types
            welcomeEmbed = new EmbedBuilder()
                .setTitle(`${category.emoji} ${category.label}`)
                .setDescription(`Thanks ${user.toString()} for opening a ticket. Our staff will assist you shortly.`)
                .setColor('#8A2BE2')
                .setThumbnail(config.embedThumbnail)
                .addFields({ name: 'Category', value: category.label })
                .setTimestamp()
                .setFooter({ text: 'Ticket System - Easy Services' });
        }

        // Create buttons for ticket management
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('ticket_claim')
                    .setLabel('Claim')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🙋'),
                new ButtonBuilder()
                    .setCustomId('ticket_close')
                    .setLabel('Close')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('🔒'),
                new ButtonBuilder()
                    .setCustomId('ticket_staff_panel')
                    .setLabel('Owner Panel')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🛠️')
            );

        // Send the welcome message to the new ticket channel
        await ticketChannel.send({ 
            content: `${user.toString()} ${staffRole ? staffRole.toString() : ''}`,
            embeds: [welcomeEmbed],
            components: [row]
        });

        // Store ticket data in the client for transcript purposes
        if (!guild.client.ticketData) {
            guild.client.ticketData = new Map();
        }

        // Prepare ticket data to store
        const ticketData = {
            openerID: user.id,
            category: category,
            openedAt: new Date(),
            channelName: ticketChannel.name
        };

        // Add custom data if available
        if (customData) {
            ticketData.customData = customData;
        }

        guild.client.ticketData.set(ticketChannel.id, ticketData);

        // Increment ticket counter and update bot status
        guild.client.ticketCount++;

        // Update bot status - we don't need to call it here anymore since we have a rotating status
        // The ticket count is already updated and will be picked up by the rotating status

        console.log(`Ticket data stored for channel ${ticketChannel.id}: ${user.tag}, ${category.label}. Total tickets: ${guild.client.ticketCount}`);

        return ticketChannel;
    } catch (error) {
        console.error('Error in createTicket:', error);
        // Re-throw the error to preserve the embed data
        throw error;
    }
}

/**
 * Cleans up orphaned ticket data for channels that no longer exist
 * @param {Client} client - The Discord client
 * @param {Guild} guild - The Discord guild
 */
function cleanupTicketData(client, guild) {
    if (!client.ticketData) return;

    for (const [channelId, ticketData] of client.ticketData.entries()) {
        const channel = guild.channels.cache.get(channelId);
        if (!channel || channel.deleted) {
            client.ticketData.delete(channelId);
            console.log(`Cleaned up orphaned ticket data for channel ${channelId}`);
        }
    }
}

module.exports = {
    createTicket,
    cleanupTicketData
};