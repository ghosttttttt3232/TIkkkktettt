const { EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');
const buttonHandler = require('../handlers/buttonHandler');
const modalHandler = require('../handlers/modalHandler');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        try {
            // Handle button interactions
            if (interaction.isButton()) {
                // Handle Amazon Card submission button
                if (interaction.customId.startsWith('amazon_card_submit_')) {
                    const userId = interaction.customId.replace('amazon_card_submit_', '');

                    // Verify that the user clicking is the same as the one who should submit
                    if (interaction.user.id !== userId) {
                        await interaction.reply({
                            content: 'Non puoi utilizzare questo bottone. È destinato solo al proprietario del ticket.',
                            ephemeral: true
                        });
                        return;
                    }

                    // Show modal for Amazon Card submission
                    const modal = {
                        title: 'Submit Amazon Gift Card',
                        custom_id: 'amazon_card_modal',
                        components: [
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'amazon_card_code',
                                        label: 'Amazon Gift Card Code',
                                        style: 1, // Short style
                                        min_length: 10,
                                        max_length: 50,
                                        placeholder: 'Inserisci il codice della tua Amazon Gift Card',
                                        required: true
                                    }
                                ]
                            },
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'card_value',
                                        label: 'Valore della carta (solo numero)',
                                        style: 1, // Short style
                                        min_length: 1,
                                        max_length: 10,
                                        placeholder: 'es. 25',
                                        required: true
                                    }
                                ]
                            }
                        ]
                    };

                    await interaction.showModal(modal);
                    return;
                }

                // Handle Apple Card submission button
                if (interaction.customId.startsWith('apple_card_submit_')) {
                    const userId = interaction.customId.replace('apple_card_submit_', '');

                    // Verify that the user clicking is the same as the one who should submit
                    if (interaction.user.id !== userId) {
                        await interaction.reply({
                            content: 'Non puoi utilizzare questo bottone. È destinato solo al proprietario del ticket.',
                            ephemeral: true
                        });
                        return;
                    }

                    // Show modal for Apple Gift Card submission
                    const modal = {
                        title: 'Submit Apple Gift Card',
                        custom_id: 'apple_card_modal',
                        components: [
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'apple_card_code',
                                        label: 'Apple Gift Card Code',
                                        style: 1, // Short style
                                        min_length: 10,
                                        max_length: 50,
                                        placeholder: 'Inserisci il codice della tua Apple Gift Card',
                                        required: true
                                    }
                                ]
                            },
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'card_value',
                                        label: 'Valore della carta (solo numero)',
                                        style: 1, // Short style
                                        min_length: 1,
                                        max_length: 10,
                                        placeholder: 'es. 25',
                                        required: true
                                    }
                                ]
                            }
                        ]
                    };

                    await interaction.showModal(modal);
                    return;
                }

                // Handle Google Card submission button
                if (interaction.customId.startsWith('google_card_submit_')) {
                    const userId = interaction.customId.replace('google_card_submit_', '');

                    // Verify that the user clicking is the same as the one who should submit
                    if (interaction.user.id !== userId) {
                        await interaction.reply({
                            content: 'Non puoi utilizzare questo bottone. È destinato solo al proprietario del ticket.',
                            ephemeral: true
                        });
                        return;
                    }

                    // Show modal for Google Play Gift Card submission
                    const modal = {
                        title: 'Submit Google Play Gift Card',
                        custom_id: 'google_card_modal',
                        components: [
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'google_card_code',
                                        label: 'Google Play Gift Card Code',
                                        style: 1, // Short style
                                        min_length: 10,
                                        max_length: 50,
                                        placeholder: 'Inserisci il codice della tua Google Play Gift Card',
                                        required: true
                                    }
                                ]
                            },
                            {
                                type: 1,
                                components: [
                                    {
                                        type: 4,
                                        custom_id: 'card_value',
                                        label: 'Valore della carta (solo numero)',
                                        style: 1, // Short style
                                        min_length: 1,
                                        max_length: 10,
                                        placeholder: 'es. 25',
                                        required: true
                                    }
                                ]
                            }
                        ]
                    };

                    await interaction.showModal(modal);
                    return;
                }

                await buttonHandler.handleInteraction(interaction, client);
                return;
            }

            // Handle modal submissions
            if (interaction.isModalSubmit()) {
                await modalHandler.handleInteraction(interaction, client);
                return;
            }

            // Handle select menu interactions
            if (interaction.isStringSelectMenu()) {
                // Check if this is a ticket category selection
                if (interaction.customId === 'ticket_category_select') {
                    // Get the selected category ID
                    const categoryId = interaction.values[0];

                    // Find the corresponding category in the config
                    const category = client.config.categories.find(cat => cat.id === categoryId);

                    if (!category) {
                        await interaction.reply({ 
                            content: 'Invalid category selected. Please try again.',
                            ephemeral: true 
                        });
                        return;
                    }

                    // Check if it's the Reset option
                    if (category.isReset) {
                        await interaction.reply({
                            content: 'Reset completed. No ticket will be created with this option.',
                            ephemeral: true
                        });
                        return;
                    }

                    // Process the ticket creation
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
                            const modalHandler = require('../handlers/modalHandler');
                            const fakeModalInteraction = {
                                customId: 'buy_ticket_modal',
                                deferReply: () => Promise.resolve(),
                                editReply: interaction.editReply.bind(interaction),
                                user: interaction.user
                            };

                            await modalHandler.handleInteraction(fakeModalInteraction, interaction.client);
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

                        // For other categories, proceed as normal
                        await interaction.deferReply({ ephemeral: true });

                        try {
                            // Import ticket creation function
                            const { createTicket } = require('../utils/ticketUtils');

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

                            // Create embed and button for ticket creation confirmation
                            const ticketCreatedEmbed = new EmbedBuilder()
                                .setTitle('Ticket Created')
                                .setDescription('Your ticket has been created. Go to ticket')
                                .setColor('#8A2BE2')
                                .setThumbnail(client.config.embedThumbnail);

                            const goToTicketButton = new ButtonBuilder()
                                .setLabel('Go to Ticket')
                                .setStyle(ButtonStyle.Link)
                                .setURL(`https://discord.com/channels/${interaction.guild.id}/${ticketChannel.id}`)
                                .setEmoji('🔗');

                            const buttonRow = new ActionRowBuilder()
                                .addComponents(goToTicketButton);

                            // Inform the user that the ticket has been created
                            await interaction.editReply({ 
                                embeds: [ticketCreatedEmbed],
                                components: [buttonRow],
                                ephemeral: true
                            });

                            return;
                        } catch (directTicketError) {
                            console.error('Error creating direct ticket:', directTicketError);

                            // Handle existing ticket error with embed and button
                            if (directTicketError.message === 'EXISTING_TICKET' && directTicketError.existingTicketId) {
                                const existingTicketEmbed = new EmbedBuilder()
                                    .setTitle('❗ Hai già un ticket aperto!')
                                    .setDescription('Non puoi aprire più di un ticket alla volta. Usa il ticket esistente per continuare la conversazione.')
                                    .setColor('#FF0000')
                                    .setThumbnail(client.config.embedThumbnail)
                                    .addFields(
                                        { name: 'Il tuo ticket', value: `<#${directTicketError.existingTicketId}>`, inline: true }
                                    )
                                    .setTimestamp()
                                    .setFooter({ text: 'Easy Services' });

                                const goToExistingTicketButton = new ButtonBuilder()
                                    .setLabel('Vai al tuo ticket')
                                    .setStyle(ButtonStyle.Link)
                                    .setURL(`https://discord.com/channels/${directTicketError.guildId}/${directTicketError.existingTicketId}`)
                                    .setEmoji('🔗');

                                const buttonRow = new ActionRowBuilder()
                                    .addComponents(goToExistingTicketButton);

                                await interaction.editReply({ 
                                    embeds: [existingTicketEmbed],
                                    components: [buttonRow],
                                    ephemeral: true 
                                });
                            } else {
                                await interaction.editReply({ 
                                    content: 'Impossibile creare il ticket. Riprova o contatta un amministratore.', 
                                    ephemeral: true 
                                });
                            }
                            return;
                        }
                    } catch (error) {
                        console.error('Error creating ticket:', error);

                        // Handle existing ticket error with embed and button
                        if (error.message === 'EXISTING_TICKET' && error.existingTicketId) {
                            const existingTicketEmbed = new EmbedBuilder()
                                .setTitle('❗ Hai già un ticket aperto!')
                                .setDescription('Non puoi aprire più di un ticket alla volta. Usa il ticket esistente per continuare la conversazione.')
                                .setColor('#FF0000')
                                .setThumbnail(client.config.embedThumbnail)
                                .addFields(
                                    { name: 'Il tuo ticket', value: `<#${error.existingTicketId}>`, inline: true }
                                )
                                .setTimestamp()
                                .setFooter({ text: 'Easy Services' });

                            const goToExistingTicketButton = new ButtonBuilder()
                                .setLabel('Vai al tuo ticket')
                                .setStyle(ButtonStyle.Link)
                                .setURL(`https://discord.com/channels/${error.guildId}/${error.existingTicketId}`)
                                .setEmoji('🔗');

                            const buttonRow = new ActionRowBuilder()
                                .addComponents(goToExistingTicketButton);

                            await interaction.editReply({ 
                                embeds: [existingTicketEmbed],
                                components: [buttonRow],
                                ephemeral: true 
                            });
                        } else {
                            await interaction.editReply({ 
                                content: 'Impossibile creare il ticket. Riprova o contatta un amministratore.', 
                                ephemeral: true 
                            });
                        }
                        return;
                    }
                }

                // Handle product selection
                else if (interaction.customId === 'product_select') {
                    const selectedProduct = interaction.values[0];
                    const pendingTicketData = client.pendingBuyTickets.get(interaction.user.id);

                    if (!pendingTicketData) {
                        await interaction.reply({
                            content: 'An error occurred: missing ticket data. Please try again.',
                            ephemeral: true
                        });
                        return;
                    }

                    try {
                        // Handle different product types
                        if (selectedProduct === 'keyser_fivem') {
                            // Trigger the handler directly instead of showing empty modal
                            const modalHandler = require('../handlers/modalHandler');
                            const fakeModalInteraction = {
                                customId: 'keyser_duration_modal',
                                deferReply: async () => await interaction.deferUpdate(),
                                editReply: interaction.editReply.bind(interaction),
                                user: interaction.user,
                                replied: false,
                                deferred: false
                            };
                            await modalHandler.handleInteraction(fakeModalInteraction, client);
                        }
                        else if (selectedProduct === 'uzui') {
                            // Trigger the handler directly instead of showing empty modal
                            const modalHandler = require('../handlers/modalHandler');
                            const fakeModalInteraction = {
                                customId: 'uzui_duration_modal',
                                deferReply: async () => await interaction.deferUpdate(),
                                editReply: interaction.editReply.bind(interaction),
                                user: interaction.user,
                                replied: false,
                                deferred: false
                            };
                            await modalHandler.handleInteraction(fakeModalInteraction, client);
                        }
                        else if (selectedProduct === 'temp_spoofer') {
                            // Trigger the handler directly instead of showing empty modal
                            const modalHandler = require('../handlers/modalHandler');
                            const fakeModalInteraction = {
                                customId: 'temp_spoofer_duration_modal',
                                deferReply: async () => await interaction.deferUpdate(),
                                editReply: interaction.editReply.bind(interaction),
                                user: interaction.user,
                                replied: false,
                                deferred: false
                            };
                            await modalHandler.handleInteraction(fakeModalInteraction, client);
                        }
                        else if (selectedProduct === 'easy_gen') {
                            // Trigger the handler directly instead of showing empty modal
                            const modalHandler = require('../handlers/modalHandler');
                            const fakeModalInteraction = {
                                customId: 'easy_gen_duration_modal',
                                deferReply: async () => await interaction.deferUpdate(),
                                editReply: interaction.editReply.bind(interaction),
                                user: interaction.user,
                                replied: false,
                                deferred: false
                            };
                            await modalHandler.handleInteraction(fakeModalInteraction, client);
                        }
                        else if (selectedProduct === 'fivem_ready' || selectedProduct === 'account_steam' || selectedProduct === 'account_discord') {
                            const productNames = {
                                'fivem_ready': 'Fivem Ready',
                                'account_steam': 'Account Steam',
                                'account_discord': 'Account Discord'
                            };

                            const modal = {
                                title: `${productNames[selectedProduct]} - Quantity`,
                                custom_id: 'quantity_modal',
                                components: [
                                    {
                                        type: 1,
                                        components: [
                                            {
                                                type: 4,
                                                custom_id: 'quantity',
                                                label: 'How many do you want?',
                                                style: 1,
                                                min_length: 1,
                                                max_length: 3,
                                                placeholder: 'es. 5',
                                                required: true
                                            }
                                        ]
                                    },
                                    {
                                        type: 1,
                                        components: [
                                            {
                                                type: 4,
                                                custom_id: 'product_type',
                                                label: 'Product Type (do not edit)',
                                                style: 1,
                                                value: productNames[selectedProduct],
                                                required: true
                                            }
                                        ]
                                    }
                                ]
                            };
                            await interaction.showModal(modal);
                        }
                        else if (selectedProduct === 'altro') {
                            const modal = {
                                title: 'Custom Product',
                                custom_id: 'altro_modal',
                                components: [
                                    {
                                        type: 1,
                                        components: [
                                            {
                                                type: 4,
                                                custom_id: 'custom_product',
                                                label: 'What do you want to buy?',
                                                style: 2,
                                                min_length: 1,
                                                max_length: 1000,
                                                placeholder: 'Describe what you want to purchase...',
                                                required: true
                                            }
                                        ]
                                    }
                                ]
                            };
                            await interaction.showModal(modal);
                        }
                    } catch (error) {
                        console.error('Error handling product selection:', error);

                        if (!interaction.replied && !interaction.deferred) {
                            await interaction.reply({
                                content: 'An error occurred while processing your selection. Please try again.',
                                ephemeral: true
                            });
                        }
                        client.pendingBuyTickets.delete(interaction.user.id);
                    }

                    return;
                }

                // Handle duration selection
                else if (interaction.customId === 'duration_select') {
                    // This is now handled by the modal handler's awaitMessageComponent
                    return;
                }

                // Check if this is a Owner Panel select menu
                else if (interaction.customId.startsWith('staff_panel_menu_')) {
                    // Extract the panel ID from the custom ID
                    const panelId = interaction.customId.replace('staff_panel_menu_', '');

                    // Get the stored panel data
                    const panelData = client.pendingStaffPanels?.get(panelId);

                    if (!panelData) {
                        await interaction.reply({
                            content: 'This Owner Panel is no longer active. Please use the Owner Panel button again.',
                            ephemeral: true
                        });
                        return;
                    }

                    // Get the selected option
                    const selectedOption = interaction.values[0];

                    // Handle the "remind user" action
                    if (selectedOption === 'remind_user') {
                        await interaction.deferUpdate(); // Acknowledge the interaction

                        try {
                            const { ticketData, channelId, guildId } = panelData;

                            // Get the user who opened the ticket
                            const opener = await client.users.fetch(ticketData.openerID);
                            const channel = await client.channels.fetch(channelId);

                            // Create the reminder embed
                            const reminderEmbed = new EmbedBuilder()
                                .setTitle('Ticket Reminder')
                                .setDescription(`You have an open ticket that requires your attention. Please check the ticket channel and respond.`)
                                .setColor('#FF0000')
                                .addFields(
                                    { name: 'Ticket Category', value: ticketData.category.label, inline: true },
                                    { name: 'Ticket Link', value: `[Click here to go to your ticket](https://discord.com/channels/${guildId}/${channelId})`, inline: true }
                                )
                                .setTimestamp()
                                .setFooter({ text: 'Easy Services' });

                            // Send the DM to the user
                            await opener.send({ embeds: [reminderEmbed] })
                                .then(async () => {
                                    // Notify only the staff member that a reminder was sent (through the ephemeral reply)
                                    // We don't need to send a public message to the channel

                                    // Update the menu interaction
                                    await interaction.editReply({
                                        content: `✅ Reminder sent to ${opener.tag}`,
                                        embeds: [],
                                        components: [],
                                    });

                                    // Clean up
                                    client.pendingStaffPanels.delete(panelId);
                                })
                                .catch(async (error) => {
                                    console.error('Error sending DM:', error);

                                    // Notify if DM couldn't be sent
                                    await interaction.editReply({
                                        content: `⚠️ Could not send a DM to ${opener.tag}. They may have DMs disabled.`,
                                        embeds: [],
                                        components: [],
                                    });

                                    // Clean up
                                    client.pendingStaffPanels.delete(panelId);
                                });
                        } catch (error) {
                            console.error('Error processing reminder action:', error);
                            await interaction.editReply({
                                content: 'An error occurred while processing this action.',
                                embeds: [],
                                components: [],
                            });

                            // Clean up
                            client.pendingStaffPanels.delete(panelId);
                        }
                    }

                    // Handle the "PayPal" action
                    else if (selectedOption === 'send_paypal') {
                        try {
                            // Store payment data for later use
                            if (!client.pendingPaymentInfo) {
                                client.pendingPaymentInfo = new Map();
                            }

                            // Store the panel data
                            client.pendingPaymentInfo.set(interaction.user.id, panelData);

                            // Create and show the modal
                            const modal = {
                                title: 'PayPal Payment Details',
                                custom_id: 'paypal_payment_modal',
                                components: [
                                    {
                                        type: 1,
                                        components: [
                                            {
                                                type: 4,
                                                custom_id: 'payment_amount',
                                                label: 'Amount (numeric only)',
                                                style: 1, // Short style
                                                min_length: 1,
                                                max_length: 10,
                                                placeholder: 'es. 25',
                                                required: true
                                            }
                                        ]
                                    },
                                    {
                                        type: 1,
                                        components: [
                                            {
                                                type: 4,
                                                custom_id: 'product_name',
                                                label: 'Product Name',
                                                style: 1, // Short style
                                                min_length: 1,
                                                max_length: 100,
                                                placeholder: 'es. Premium Subscription',
                                                required: true
                                            }
                                        ]
                                    },
                                    {
                                        type: 1,
                                        components: [
                                            {
                                                type: 4,
                                                custom_id: 'quantity',
                                                label: 'Quantity',
                                                style: 1, // Short style
                                                min_length: 1,
                                                max_length: 5,
                                                placeholder: 'es. 1',
                                                required: true
                                            }
                                        ]
                                    }
                                ]
                            };

                            // Show the modal
                            await interaction.showModal(modal);
                        } catch (error) {
                            console.error('Error showing PayPal modal:', error);
                            await interaction.reply({ 
                                content: 'An error occurred while processing your request.', 
                                ephemeral: true 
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
                                console.error('Error sending Apple Card DM:', error);

                                // Notify if DM couldn't be sent
                                await interaction.editReply({
                                    content: `⚠️ Could not send Apple Card request to ${opener.tag}. They may have DMs disabled.`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            });
                        } catch (error) {
                            console.error('Error processing Apple Card action:', error);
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
                                .setTitle('🎮 Google Play Gift Card Required')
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
                                .setEmoji('🎮');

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
                                console.error('Error sending Google Card DM:', error);

                                // Notify if DM couldn't be sent
                                await interaction.editReply({
                                    content: `⚠️ Could not send Google Card request to ${opener.tag}. They may have DMs disabled.`,
                                    embeds: [],
                                    components: [],
                                });

                                // Clean up
                                client.pendingStaffPanels.delete(panelId);
                            });
                        } catch (error) {
                            console.error('Error processing Google Card action:', error);
                            await interaction.editReply({
                                content: 'An error occurred while processing this action.',
                                embeds: [],
                                components: [],
                            });

                            // Clean up
                            client.pendingStaffPanels.delete(panelId);
                        }
                    }

                    return;
                }

                // Handle payment method selection
                else if (interaction.customId === 'payment_method_select') {
                    // This is handled by the modal handler's awaitMessageComponent
                    return;
                }
            }

            // Handle slash commands if implemented
            if (interaction.isChatInputCommand()) {
                const command = client.commands.get(interaction.commandName);

                if (!command) {
                    console.error(`No command matching ${interaction.commandName} was found.`);
                    return;
                }

                try {
                    await command.execute(interaction, client);
                } catch (error) {
                    console.error(`Error executing ${interaction.commandName}:`, error);

                    if (interaction.replied || interaction.deferred) {
                        await interaction.followUp({ content: 'There was an error executing this command!', ephemeral: true });
                    } else {
                        await interaction.reply({ content: 'There was an error executing this command!', ephemeral: true });
                    }
                }
            }
        } catch (error) {
            console.error('❌ Error in interaction handler:', error);
            console.log('🔄 Bot continues running...');

            // Try to respond to the user if possible
            try {
                if (!interaction.replied && !interaction.deferred) {
                    await interaction.reply({ 
                        content: 'Si è verificato un errore temporaneo. Riprova tra poco.', 
                        ephemeral: true 
                    });
                }
            } catch (responseError) {
                console.error('❌ Could not send error response:', responseError);
            }
        }
    }
};