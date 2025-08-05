const { EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const { createTicket } = require('../utils/ticketUtils');
const config = require('../config.js');

const buttons = new Map();

// Load button handlers
function loadButtons(client) {
    // Ticket creation buttons
    config.categories.forEach(category => {
        buttons.set(`ticket_create_${category.id}`, async (interaction) => {
            try {
                // For "Buy" tickets, show product selection dropdown
                if (category.label === 'Buy') {
                    await interaction.deferReply({ ephemeral: true });

                    // Store category info for later use
                    if (!interaction.client.pendingBuyTickets) {
                        interaction.client.pendingBuyTickets = new Map();
                    }

                    interaction.client.pendingBuyTickets.set(interaction.user.id, {
                        category: category,
                        guild: interaction.guild
                    });

                    // Simulate the modal call to trigger product selection
                    const { modalHandler } = require('../handlers/modalHandler');
                    const fakeModalInteraction = {
                        customId: 'buy_ticket_modal',
                        deferReply: () => Promise.resolve(),
                        editReply: interaction.editReply.bind(interaction),
                        user: interaction.user
                    };

                    await modalHandler.handleInteraction(fakeModalInteraction, interaction.client);
                    return;
                }

                // For "Support" tickets, show a modal asking for problem description
                if (category.label === 'Support') {
                    const modal = {
                        title: 'Support Request',
                        custom_id: 'support_ticket_modal',
                        components: [
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'problem_description',
                                        label: 'Descrivi il tuo problema',
                                        style: 2, // Paragraph style
                                        min_length: 10,
                                        max_length: 1000,
                                        placeholder: 'Descrivi dettagliatamente il problema che stai riscontrando...',
                                        required: true
                                    }
                                ]
                            }
                        ]
                    };

                    // Store category info for later use in modal handler
                    if (!interaction.client.pendingSupportTickets) {
                        interaction.client.pendingSupportTickets = new Map();
                    }

                    interaction.client.pendingSupportTickets.set(interaction.user.id, {
                        category: category,
                        guild: interaction.guild
                    });

                    await interaction.showModal(modal);
                    return;
                }

                // For "Partner" tickets, show a modal first asking for the server invite link
                if (category.label === 'Partner') {
                    const modal = {
                        title: 'Partner Request Information',
                        custom_id: 'partner_ticket_modal',
                        components: [
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'server_invite',
                                        label: 'Your Discord Server Invite Link',
                                        style: 1, // Short input style
                                        min_length: 8,
                                        max_length: 200,
                                        placeholder: 'discord.gg/yourserver or https://discord.gg/yourserver',
                                        required: true
                                    }
                                ]
                            }
                        ]
                    };

                    // Store category info for later use in modal handler
                    if (!interaction.client.pendingPartnerTickets) {
                        interaction.client.pendingPartnerTickets = new Map();
                    }

                    interaction.client.pendingPartnerTickets.set(interaction.user.id, {
                        category: category,
                        guild: interaction.guild
                    });

                    await interaction.showModal(modal);
                    return;
                }

                // For other categories, proceed as normal
                await interaction.deferReply({ ephemeral: true });

                // Create the ticket directly
                const ticketChannel = await createTicket(
                    interaction.guild,
                    interaction.user,
                    category
                );

                if (!ticketChannel) {
                    await interaction.editReply({ 
                        content: 'Unable to create the ticket. Please try again or contact an administrator.',
                        ephemeral: true
                    });
                    return;
                }

                // Inform the user that the ticket has been created
                await interaction.editReply({ 
                    content: `Your ticket has been created: ${ticketChannel}`,
                    ephemeral: true
                });

            } catch (error) {
                console.error('Error displaying ticket confirmation:', error);

                // Handle existing ticket error with embed and button
                if (error.message === 'EXISTING_TICKET' && error.existingTicketId) {
                    // Create existing ticket embed
                    const existingTicketEmbed = new EmbedBuilder()
                        .setTitle('❗ Hai già un ticket aperto!')
                        .setDescription('Non puoi aprire più di un ticket alla volta. Usa il ticket esistente per continuare la conversazione.')
                        .setColor('#FF0000')
                        .addFields(
                            { name: 'Il tuo ticket', value: `<#${error.existingTicketId}>`, inline: true }
                        )
                        .setTimestamp()
                        .setFooter({ text: 'Easy Services' })
                        .setThumbnail(config.embedThumbnail);

                    // Create button to go to existing ticket
                    const buttonRow = new ActionRowBuilder()
                        .addComponents(
                            new ButtonBuilder()
                                .setLabel('Vai al tuo ticket')
                                .setStyle(ButtonStyle.Link)
                                .setURL(`https://discord.com/channels/${error.guildId}/${error.existingTicketId}`)
                        );

                    try {
                        if (!interaction.replied && !interaction.deferred) {
                            await interaction.reply({ 
                                embeds: [existingTicketEmbed],
                                components: [buttonRow],
                                ephemeral: true 
                            });
                        } else {
                            await interaction.editReply({ 
                                embeds: [existingTicketEmbed],
                                components: [buttonRow],
                                ephemeral: true 
                            });
                        }
                    } catch (replyError) {
                        console.error('Error sending existing ticket embed:', replyError);
                    }
                } else {
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply({ 
                            content: error.message.includes('You already have') ? error.message : 'Unable to create the ticket. Please try again or contact an administrator.', 
                            ephemeral: true 
                        });
                    } else {
                        await interaction.editReply({ 
                            content: error.message.includes('You already have') ? error.message : 'Unable to create the ticket. Please try again or contact an administrator.', 
                            ephemeral: true 
                        });
                    }
                }
            }
        });
    });



    // Button to claim the ticket
    buttons.set('ticket_claim', async (interaction) => {
        try {
            // Check if user has staff role
            const staffRoleID = '1376911758060683284';
            const hasStaffRole = interaction.member.roles.cache.has(staffRoleID);

            // Check for fallback staff roles (roles containing 'staff', 'mod', or 'admin' in their name)
            const hasFallbackStaffRole = interaction.member.roles.cache.some(role => 
                role.name.toLowerCase().includes('staff') || 
                role.name.toLowerCase().includes('mod') || 
                role.name.toLowerCase().includes('admin')
            );

            if (!hasStaffRole && !hasFallbackStaffRole) {
                return await interaction.reply({
                    content: 'You do not have permission to claim tickets. Only staff members can use this button.',
                    ephemeral: true
                });
            }

            const claimedEmbed = new EmbedBuilder()
                .setTitle('Ticket Claimed')
                .setDescription(`This ticket has been claimed by ${interaction.user.toString()}`)
                .setColor('#8A2BE2')
                .setTimestamp();

            await interaction.reply({ embeds: [claimedEmbed] });
        } catch (error) {
            console.error('Error claiming ticket:', error);
            await interaction.reply({ 
                content: 'An error occurred while claiming this ticket.', 
                ephemeral: true 
            });
        }
    });

    // Button to close the ticket
    buttons.set('ticket_close', async (interaction) => {
        try {
            // Check if user has staff role
            const staffRoleID = '1376911758060683284';
            const hasStaffRole = interaction.member.roles.cache.has(staffRoleID);

            // Check for fallback staff roles (roles containing 'staff', 'mod', or 'admin' in their name)
            const hasFallbackStaffRole = interaction.member.roles.cache.some(role => 
                role.name.toLowerCase().includes('staff') || 
                role.name.toLowerCase().includes('mod') || 
                role.name.toLowerCase().includes('mod') || 
                role.name.toLowerCase().includes('admin')
            );

            // Only allow staff members to close tickets
            if (!hasStaffRole && !hasFallbackStaffRole) {
                return await interaction.reply({
                    content: 'You do not have permission to close tickets. Only staff members can use this button.',
                    ephemeral: true
                });
            }

            const modal = {
                title: 'Close Ticket',
                custom_id: 'ticket_close_modal',
                components: [
                    {
                        type: 1,
                        components: [
                            {
                                type: 4,
                                custom_id: 'close_reason',
                                label: 'Why are you closing this ticket?',
                                style: 2,
                                min_length: 1,
                                max_length: 1000,
                                placeholder: 'Enter the reason for closing the ticket...',
                                required: true
                            }
                        ]
                    }
                ]
            };

            await interaction.showModal(modal);
        } catch (error) {
            console.error('Error displaying ticket close modal:', error);
            await interaction.reply({ 
                content: 'An error occurred while processing your request.', 
                ephemeral: true 
            });
        }
    });

    // Button for Owner Panel
    buttons.set('ticket_staff_panel', async (interaction) => {
        try {
            // Check if user has staff role
            const staffRoleID = '1376911758060683284';
            const hasStaffRole = interaction.member.roles.cache.has(staffRoleID);

            // Check for fallback staff roles (roles containing 'staff', 'mod', or 'admin' in their name)
            const hasFallbackStaffRole = interaction.member.roles.cache.some(role => 
                role.name.toLowerCase().includes('staff') || 
                role.name.toLowerCase().includes('mod') || 
                role.name.toLowerCase().includes('admin')
            );

            // Only allow staff members to use the Owner Panel
            if (!hasStaffRole && !hasFallbackStaffRole) {
                return await interaction.reply({
                    content: 'You do not have permission to use the Owner Panel. Only staff members can use this feature.',
                    ephemeral: true
                });
            }

            // Get ticket data
            const ticketData = interaction.client.ticketData?.get(interaction.channel.id);

            if (!ticketData) {
                return await interaction.reply({
                    content: 'Cannot find ticket data for this channel.',
                    ephemeral: true
                });
            }

            // Create the Owner Panel embed
            const staffPanelEmbed = new EmbedBuilder()
                .setTitle('Owner Panel')
                .setDescription('Select an action from the dropdown menu below.')
                .setColor('#8A2BE2')
                .addFields(
                    { name: 'Ticket Channel', value: interaction.channel.toString(), inline: true },
                    { name: 'Category', value: ticketData.category.label, inline: true }
                )
                .setTimestamp()
                .setFooter({ text: 'Easy Services - Staff Tools' });

            // Create the dropdown menu
            const select = new ActionRowBuilder()
                .addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId('staff_panel_menu')
                        .setPlaceholder('Select an action')
                        .addOptions([
                            {
                                label: 'Remind User',
                                description: 'Send a DM to the user to remind them to respond',
                                value: 'remind_user',
                                emoji: '📢'
                            },
                            {
                                label: 'PayPal',
                                description: 'Send PayPal payment information to the user',
                                value: 'send_paypal',
                                emoji: '<:PayPal:1384858542892388413>'
                            },
                            {
                                label: 'Apple Pay/Gift Card',
                                description: 'Send Apple Pay/Gift Card payment information to the user',
                                value: 'send_apple',
                                emoji: '<:ApplePay:1384858532670738454>'
                            },
                            {
                                label: 'Google Pay/Gift Card',
                                description: 'Send Google Pay/Gift Card payment information to the user',
                                value: 'send_google',
                                emoji: '<:Google:1385649266474745926>'
                            }
                        ])
                );

            // Store relevant data for the collector
            interaction.client.staffPanelData = {
                ...interaction.client.staffPanelData,
                [interaction.channel.id]: {
                    ticketData: ticketData,
                    ticketChannelId: interaction.channel.id,
                    ticketLink: `https://discord.com/channels/${interaction.guild.id}/${interaction.channel.id}`
                }
            };

            // Send the panel and setup collector
            const response = await interaction.reply({
                embeds: [staffPanelEmbed],
                components: [select],
                ephemeral: true
            });

            // Instead of using a collector, handle the select menu in the interactionCreate event
            // Store the data needed for processing the interaction
            if (!client.pendingStaffPanels) {
                client.pendingStaffPanels = new Map();
            }

            // Generate a unique ID for this specific Owner Panel interaction
            const panelId = `staff_panel_${Date.now()}_${interaction.channel.id}`;

            // Store relevant data
            client.pendingStaffPanels.set(panelId, {
                ticketData: ticketData,
                channelId: interaction.channel.id,
                guildId: interaction.guild.id,
                messageId: response.id,
                userId: interaction.user.id
            });

            // Add custom ID to the select menu that includes the panel ID
            const selectMenu = select.components[0];
            selectMenu.setCustomId(`staff_panel_menu_${panelId}`);

            // Update the reply with the new custom ID
            await interaction.editReply({
                embeds: [staffPanelEmbed],
                components: [select],
                ephemeral: true
            });

            // Set a timeout to automatically clean up after 5 minutes
            setTimeout(() => {
                client.pendingStaffPanels.delete(panelId);
            }, 300000); // 5 minutes
        } catch (error) {
            console.error('Error displaying Owner Panel:', error);
            await interaction.reply({ 
                content: 'An error occurred while processing your request.', 
                ephemeral: true 
            });
        }
    });

    return buttons;
}

// Handle button interactions
async function handleInteraction(interaction, client) {
    const customId = interaction.customId;

    // Load buttons if they're not loaded yet
    if (!client.buttonHandlers) {
        client.buttonHandlers = loadButtons(client);
    }

    // Find the button handler
    const buttonHandler = client.buttonHandlers.get(customId);

    if (buttonHandler) {
        await buttonHandler(interaction);
    } else {
        console.log(`No handler found for button with ID: ${customId}`);
    }
}

module.exports = {
    handleInteraction,
    loadButtons
};
const { ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');

module.exports.handleSelectMenu = async (interaction, client) => {
    if (!interaction.isStringSelectMenu()) return;

    const { guild, member, customId, values } = interaction;
    const selectedOption = values[0];

    if (customId.startsWith('staff_panel_menu')) {
        // Extract the panelId from the customId
        const panelId = customId.split('staff_panel_menu_')[1];

        // Retrieve stored data
        const panelData = client.pendingStaffPanels.get(panelId);

        if (!panelData) {
            return await interaction.reply({
                content: 'This panel has expired. Please reopen the Owner Panel.',
                ephemeral: true
            });
        }

        // Handle different actions based on the selected option
        if (selectedOption === 'remind_user') {
            await interaction.deferUpdate();

            try {
                const { ticketData, channelId, guildId } = panelData;

                // Get the user who opened the ticket
                const opener = await client.users.fetch(ticketData.openerID);

                // Send a DM to the user to remind them
                await opener.send(`Gentile utente, ti ricordiamo di rispondere al ticket <#${channelId}>.`);

                // Notify the staff member that the reminder was sent
                await interaction.editReply({
                    content: `✅ Reminder sent to ${opener.tag} via DM`,
                    embeds: [],
                    components: [],
                });

                // Clean up
                client.pendingStaffPanels.delete(panelId);
            } catch (error) {
                console.error('Error sending reminder:', error);
                await interaction.editReply({
                    content: 'An error occurred while sending the reminder.',
                    embeds: [],
                    components: [],
                });

                // Clean up
                client.pendingStaffPanels.delete(panelId);
            }
        } else if (selectedOption === 'send_paypal') {
            await interaction.deferUpdate();

            try {
                const { ticketData, channelId, guildId } = panelData;

                // Get the user who opened the ticket
                const opener = await client.users.fetch(ticketData.openerID);

                // Send the PayPal payment information to the user via DM
                await opener.send('Gentile utente, ecco le informazioni per effettuare il pagamento tramite PayPal: [INSERIRE QUI LE INFORMAZIONI].');

                // Notify the staff member that the information was sent
                await interaction.editReply({
                    content: `✅ PayPal payment information sent to ${opener.tag} via DM`,
                    embeds: [],
                    components: [],
                });

                // Clean up
                client.pendingStaffPanels.delete(panelId);
            } catch (error) {
                console.error('Error sending PayPal info:', error);
                await interaction.editReply({
                    content: 'An error occurred while sending the PayPal information.',
                    embeds: [],
                    components: [],
                });

                // Clean up
                client.pendingStaffPanels.delete(panelId);
            }
        }
        // Handle the "Amazon Card" action
                    else if (selectedOption === 'send_amazon') {
                        await interaction.deferUpdate();

                        try {
                            const { ticketData, channelId, guildId } = panelData;

                            // Get the user who opened the ticket
                            const opener = await client.users.fetch(ticketData.openerID);

                            // Create the Amazon Card embed with button for DM
                            const amazonRequestEmbed = new EmbedBuilder()
                                .setTitle('🎁 Amazon Gift Card Required')
                                .setDescription('Per completare il tuo ordine, è necessario fornire una Amazon Gift Card. Clicca il bottone qui sotto per inviare i dettagli della carta.')
                                .setColor('#FF9900')
                                .addFields(
                                    { name: 'Istruzioni', value: '• Assicurati che la carta sia valida e non utilizzata\n• Inserisci il codice completo della carta\n• Specifica il valore della carta in Euro' }
                                )
                                .setTimestamp()
                                .setFooter({ text: 'Easy Services' });

                            // Create button for submitting Amazon Card
                            const { ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');
                            const submitButton = new ButtonBuilder()
                                .setCustomId(`amazon_card_submit_${ticketData.openerID}`)
                                .setLabel('Invia Amazon Gift Card')
                                .setStyle(ButtonStyle.Primary)
                                .setEmoji('🎁');

                            const buttonRow = new ActionRowBuilder()
                                .addComponents(submitButton);

                            // Send the DM to the user
                            await opener.send({ 
                                embeds: [amazonRequestEmbed],
                                components: [buttonRow]
                            })
                            .then(async () => {
                                // Notify the staff member that the request was sent
                                await interaction.editReply({
                                    content: `✅ Amazon Gift Card request sent to ${opener.tag} via DM`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            })
                            .catch(async (error) => {
                                console.error('Error sending Amazon Card DM:', error);

                                // Notify if DM couldn't be sent
                                await interaction.editReply({
                                    content: `⚠️ Could not send Amazon Card request to ${opener.tag}. They may have DMs disabled.`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            });
                        } catch (error) {
                            console.error('Error processing Amazon Card action:', error);
                            await interaction.editReply({
                                content: 'An error occurred while processing this action.',
                                embeds: [],
                                components: [],
                            });

                            // Clean up
                            client.pendingStaffPanels.delete(panelId);
                        }
                    }

                    // Handle the "Apple Pay/Gift Card" action
                    else if (selectedOption === 'send_apple') {
                        await interaction.deferUpdate();

                        try {
                            const { ticketData, channelId, guildId } = panelData;

                            // Get the user who opened the ticket
                            const opener = await client.users.fetch(ticketData.openerID);

                            // Create the Apple Gift Card embed with button for DM
                            const appleRequestEmbed = new EmbedBuilder()
                                .setTitle('🍎 Apple Gift Card Required')
                                .setDescription('Per completare il tuo ordine, è necessario fornire una Apple Gift Card. Clicca il bottone qui sotto per inviare i dettagli della carta.')
                                .setColor('#007AFF')
                                .addFields(
                                    { name: 'Istruzioni', value: '• Assicurati che la carta sia valida e non utilizzata\n• Inserisci il codice completo della carta\n• Specifica il valore della carta in Euro' }
                                )
                                .setTimestamp()
                                .setFooter({ text: 'Easy Services' });

                            // Create button for submitting Apple Gift Card
                            const submitButton = new ButtonBuilder()
                                .setCustomId(`apple_card_submit_${ticketData.openerID}`)
                                .setLabel('Invia Apple Gift Card')
                                .setStyle(ButtonStyle.Primary)
                                .setEmoji('🍎');

                            const buttonRow = new ActionRowBuilder()
                                .addComponents(submitButton);

                            // Send the DM to the user
                            await opener.send({ 
                                embeds: [appleRequestEmbed],
                                components: [buttonRow]
                            })
                            .then(async () => {
                                // Notify the staff member that the request was sent
                                await interaction.editReply({
                                    content: `✅ Apple Gift Card request sent to ${opener.tag} via DM`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            })
                            .catch(async (error) => {
                                console.error('Error sending Apple Gift Card DM:', error);

                                // Notify if DM couldn't be sent
                                await interaction.editReply({
                                    content: `⚠️ Could not send Apple Gift Card request to ${opener.tag}. They may have DMs disabled.`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            });
                        } catch (error) {
                            console.error('Error processing Apple Gift Card action:', error);
                            await interaction.editReply({
                                content: 'An error occurred while processing this action.',
                                embeds: [],
                                components: [],
                            });

                            // Clean up
                            client.pendingStaffPanels.delete(panelId);
                        }
                    }

                    // Handle the "Google Pay/Gift Card" action
                    else if (selectedOption === 'send_google') {
                        await interaction.deferUpdate();

                        try {
                            const { ticketData, channelId, guildId } = panelData;

                            // Get the user who opened the ticket
                            const opener = await client.users.fetch(ticketData.openerID);

                            // Create the Google Play Gift Card embed with button for DM
                            const googleRequestEmbed = new EmbedBuilder()
                                .setTitle('📱 Google Play Gift Card Required')
                                .setDescription('Per completare il tuo ordine, è necessario fornire una Google Play Gift Card. Clicca il bottone qui sotto per inviare i dettagli della carta.')
                                .setColor('#4285F4')
                                .addFields(
                                    { name: 'Istruzioni', value: '• Assicurati che la carta sia valida e non utilizzata\n• Inserisci il codice completo della carta\n• Specifica il valore della carta in Euro' }
                                )
                                .setTimestamp()
                                .setFooter({ text: 'Easy Services' });

                            // Create button for submitting Google Play Gift Card
                            const submitButton = new ButtonBuilder()
                                .setCustomId(`google_card_submit_${ticketData.openerID}`)
                                .setLabel('Invia Google Play Gift Card')
                                .setStyle(ButtonStyle.Primary)
                                .setEmoji('📱');

                            const buttonRow = new ActionRowBuilder()
                                .addComponents(submitButton);

                            // Send the DM to the user
                            await opener.send({ 
                                embeds: [googleRequestEmbed],
                                components: [buttonRow]
                            })
                            .then(async () => {
                                // Notify the staff member that the request was sent
                                await interaction.editReply({
                                    content: `✅ Google Play Gift Card request sent to ${opener.tag} via DM`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            })
                            .catch(async (error) => {
                                console.error('Error sending Google Play Gift Card DM:', error);

                                // Notify if DM couldn't be sent
                                await interaction.editReply({
                                    content: `⚠️ Could not send Google Play Gift Card request to ${opener.tag}. They may have DMs disabled.`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            });
                        } catch (error) {
                            console.error('Error processing Google Play Gift Card action:', error);
                            await interaction.editReply({
                                content: 'An error occurred while processing this action.',
                                embeds: [],
                                components: [],
                            });

                            // Clean up
                            client.pendingStaffPanels.delete(panelId);
                        }
                    }

        // Clean up if no action was taken
        else {
            console.log(`No action taken for selected option: ${selectedOption}`);
            client.pendingStaffPanels.delete(panelId);
        }
    }
};