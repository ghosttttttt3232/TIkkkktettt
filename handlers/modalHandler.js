const { 
    EmbedBuilder, 
    PermissionFlagsBits, 
    ActionRowBuilder, 
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    ComponentType,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');
const { createTicket } = require('../utils/ticketUtils');
const { createTranscript, sendTranscript } = require('../utils/transcriptUtils');
const { getServerInfoFromInvite } = require('../utils/inviteUtils');
const { validateInvoiceId } = require('../utils/invoiceUtils');

// Handle modal submissions
async function handleInteraction(interaction, client) {
    const modalId = interaction.customId;

    // Handle product selection for buy tickets
    if (modalId === 'buy_ticket_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get the stored category info
            const pendingTicketData = client.pendingBuyTickets.get(interaction.user.id);
            if (!pendingTicketData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing ticket data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            // Create product selection dropdown
            const productSelect = new ActionRowBuilder()
                .addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId('product_select')
                        .setPlaceholder('Select a product')
                        .addOptions(
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Keyser Fivem')
                                .setDescription('Fivem Cheat')
                                .setValue('keyser_fivem')
                                .setEmoji('<:keyser:1384858539595665419>'),
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Uzui')
                                .setDescription('Fivem Cheat')
                                .setValue('uzui')
                                .setEmoji('<:uzui:1384858527281184839>'),
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Temp Spoofer')
                                .setDescription('Temporary spoofer Fivem')
                                .setValue('temp_spoofer')
                                .setEmoji('<:SpooferIcon:1384858546692423781>'),
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Easy Gen')
                                .setDescription('Generator: Discord,Steam,Fivem Ready.')
                                .setValue('easy_gen')
                                .setEmoji('<:PaysafeCard:1384858529663291503>'),
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Fivem Ready')
                                .setDescription('Ready accounts for FiveM')
                                .setValue('fivem_ready')
                                .setEmoji('<:fivem:1384858537531801671>'),
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Account Steam')
                                .setDescription('Steam accounts')
                                .setValue('account_steam')
                                .setEmoji('<:steam:1384858549833957507>'),
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Account Discord')
                                .setDescription('Discord accounts')
                                .setValue('account_discord')
                                .setEmoji('<:member:1384858541428314273>'),
                            new StringSelectMenuOptionBuilder()
                                .setLabel('Altro')
                                .setDescription('Other products')
                                .setValue('altro')
                                .setEmoji('⚙️')
                        )
                );

            // Create embed for product selection
            const productEmbed = new EmbedBuilder()
                .setTitle('Select Product')
                .setDescription('Please select the product you want to purchase from the menu below.')
                .setColor('#8A2BE2')
                .setTimestamp()
                .setFooter({ text: 'Easy Services' });

            // Send the dropdown message
            const productMessage = await interaction.editReply({
                embeds: [productEmbed],
                components: [productSelect],
                ephemeral: true
            });

            // Store reference for later use
            client.pendingBuyTickets.set(interaction.user.id, {
                ...pendingTicketData,
                messageId: productMessage.id
            });

        } catch (error) {
            console.error('Error creating product selection:', error);
            await interaction.editReply({ 
                content: 'An error occurred while loading products. Please try again.',
                ephemeral: true
            });
            client.pendingBuyTickets.delete(interaction.user.id);
        }
    }

    // Handle duration selection modals for different products
    else if (modalId === 'keyser_duration_modal') {
        await handleDurationSelection(interaction, client, 'Keyser Fivem', {
            '1_day': { label: '1 Day', price: '€4.90' },
            '1_week': { label: '1 Week', price: '€9.90' },
            '1_month': { label: '1 Month', price: '€13.90' },
            'lifetime': { label: 'Lifetime', price: '€29.90' }
        });
    }

    else if (modalId === 'uzui_duration_modal') {
        await handleDurationSelection(interaction, client, 'Uzui', {
            '1_day': { label: '1 Day', price: '€3.99' },
            '1_week': { label: '1 Week', price: '€7.99' },
            '1_month': { label: '1 Month', price: '€13.99' },
            'lifetime': { label: 'Lifetime', price: '€29.99' }
        });
    }

    else if (modalId === 'temp_spoofer_duration_modal') {
        await handleDurationSelection(interaction, client, 'Temp Spoofer', {
            '1_day': { label: '1 Day', price: '€2.50' },
            '1_week': { label: '1 Week', price: '€7.50' },
            '1_month': { label: '1 Month', price: '€13.00' },
            'lifetime': { label: 'Lifetime', price: '€25.00' }
        });
    }

    else if (modalId === 'easy_gen_duration_modal') {
        await handleDurationSelection(interaction, client, 'Easy Gen', {
            '1_day': { label: '1 Giorno', price: '€3.50' },
            '1_week': { label: '1 Settimana', price: '€7.00' },
            '1_month': { label: '1 Mese', price: '€15.00' },
            '3_months': { label: '3 Mesi', price: '€22.00' },
            'lifetime': { label: 'Lifetime', price: '€25.00' }
        });
    }

    else if (modalId === 'quantity_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            const quantity = interaction.fields.getTextInputValue('quantity');
            const productType = interaction.fields.getTextInputValue('product_type');

            const pendingTicketData = client.pendingBuyTickets.get(interaction.user.id);
            if (!pendingTicketData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing ticket data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            await showPaymentMethodSelection(interaction, client, productType, null, quantity);

        } catch (error) {
            console.error('Error processing quantity modal:', error);
            await interaction.editReply({ 
                content: 'An error occurred while processing your request. Please try again.',
                ephemeral: true
            });
            client.pendingBuyTickets.delete(interaction.user.id);
        }
    }

    else if (modalId === 'altro_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            const customProduct = interaction.fields.getTextInputValue('custom_product');

            const pendingTicketData = client.pendingBuyTickets.get(interaction.user.id);
            if (!pendingTicketData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing ticket data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            await showPaymentMethodSelection(interaction, client, customProduct);

        } catch (error) {
            console.error('Error processing altro modal:', error);
            await interaction.editReply({ 
                content: 'An error occurred while processing your request. Please try again.',
                ephemeral: true
            });
            client.pendingBuyTickets.delete(interaction.user.id);
        }
    }

    // Handle partner ticket modal
    else if (modalId === 'partner_ticket_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get server invite link from modal
            const serverInvite = interaction.fields.getTextInputValue('server_invite');
            console.log(`[PARTNER TICKET] Received server invite: ${serverInvite}`);

            // Get the stored category info
            const pendingTicketData = client.pendingPartnerTickets.get(interaction.user.id);
            if (!pendingTicketData) {
                console.log(`[PARTNER TICKET] Error: Missing pendingTicketData for user ${interaction.user.id}`);
                await interaction.editReply({ 
                    content: 'An error occurred: missing ticket data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            await interaction.editReply({ 
                content: `Fetching information about your server from the invite link...`,
                ephemeral: true
            });

            // Get server info from invite
            console.log(`[PARTNER TICKET] Fetching server info for: ${serverInvite}`);
            const serverInfo = await getServerInfoFromInvite(serverInvite);
            console.log(`[PARTNER TICKET] Server info result:`, serverInfo);

            if (!serverInfo) {
                console.log(`[PARTNER TICKET] Failed to get server info for: ${serverInvite}`);
                await interaction.editReply({ 
                    content: 'Unable to fetch server information from the provided invite link. Please make sure the invite is valid and not expired.',
                    ephemeral: true
                });
                return;
            }

            await interaction.editReply({ 
                content: `Server information found! Creating your partner ticket...`,
                ephemeral: true
            });

            // Create ticket with the custom info
            const ticketChannel = await createTicket(
                pendingTicketData.guild,
                interaction.user,
                pendingTicketData.category,
                { // Custom ticket data
                    serverName: serverInfo.name,
                    serverInvite: serverInvite,
                    serverMemberCount: serverInfo.memberCount,
                    serverIcon: serverInfo.icon
                }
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
                .setURL(`https://discord.com/channels/${pendingTicketData.guild.id}/${ticketChannel.id}`)
                .setEmoji('🔗');

            const buttonRow = new ActionRowBuilder()
                .addComponents(goToTicketButton);

            // Inform the user that the ticket has been created
            await interaction.editReply({ 
                embeds: [ticketCreatedEmbed],
                components: [buttonRow],
                ephemeral: true
            });

            // Clean up
            client.pendingPartnerTickets.delete(interaction.user.id);
            console.log(`[PARTNER TICKET] Successfully created ticket for user ${interaction.user.id}`);

        } catch (error) {
            console.error('Error processing partner ticket modal:', error);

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
                    content: 'Si è verificato un errore durante la creazione del ticket. Riprova.',
                    ephemeral: true
                });
            }

            // Clean up
            client.pendingPartnerTickets.delete(interaction.user.id);
        }
    }

    // Handle support ticket modal
    else if (modalId === 'support_ticket_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get problem description from modal
            const problemDescription = interaction.fields.getTextInputValue('problem_description');
            console.log(`[SUPPORT TICKET] Received problem description: ${problemDescription}`);

            // Get the stored category info
            const pendingTicketData = client.pendingSupportTickets.get(interaction.user.id);
            if (!pendingTicketData) {
                console.log(`[SUPPORT TICKET] Error: Missing pendingTicketData for user ${interaction.user.id}`);
                await interaction.editReply({ 
                    content: 'An error occurred: missing ticket data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            await interaction.editReply({ 
                content: `Creating your support ticket...`,
                ephemeral: true
            });

            // Create ticket with the custom info
            const ticketChannel = await createTicket(
                pendingTicketData.guild,
                interaction.user,
                pendingTicketData.category,
                { // Custom ticket data
                    problemDescription: problemDescription
                }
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
                .setURL(`https://discord.com/channels/${pendingTicketData.guild.id}/${ticketChannel.id}`)
                .setEmoji('🔗');

            const buttonRow = new ActionRowBuilder()
                .addComponents(goToTicketButton);

            // Inform the user that the ticket has been created
            await interaction.editReply({ 
                embeds: [ticketCreatedEmbed],
                components: [buttonRow],
                ephemeral: true
            });

            // Clean up
            client.pendingSupportTickets.delete(interaction.user.id);
            console.log(`[SUPPORT TICKET] Successfully created ticket for user ${interaction.user.id}`);

        } catch (error) {
            console.error('Error processing support ticket modal:', error);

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
                    content: 'Si è verificato un errore durante la creazione del ticket. Riprova.',
                    ephemeral: true
                });
            }

            // Clean up
            client.pendingSupportTickets.delete(interaction.user.id);
        }
    }



    // Handle PayPal payment modal
    else if (modalId === 'paypal_payment_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get payment details from modal
            const paypalUsername = "EasyyServices"; // Usa il valore predefinito invece di chiederlo
            const paymentAmount = interaction.fields.getTextInputValue('payment_amount');
            const productName = interaction.fields.getTextInputValue('product_name');
            const quantity = interaction.fields.getTextInputValue('quantity');

            // Get the stored panel data
            const panelData = client.pendingPaymentInfo.get(interaction.user.id);
            if (!panelData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing payment data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            const { ticketData, channelId, guildId } = panelData;

            // Get the user who opened the ticket
            const opener = await client.users.fetch(ticketData.openerID);
            const channel = await client.channels.fetch(channelId);

            // Create PayPal.me link
            const paypalLink = `https://www.paypal.me/${paypalUsername}/${paymentAmount}`;

            // Create the PayPal embed
            const paypalEmbed = new EmbedBuilder()
                .setColor('#8A2BE2')
                .setTitle('📌 Your Order')
                .setDescription(`


• <:cash:1378797342022570004> **TOTAL:** \`${paymentAmount}€\`  
• <:stock:1378797344467980298> **PRODUCT:** \`${productName}\`  
• <:cart:1378797340298707055> **QUANTITY:** \`${quantity}\`  

‼️ **IMPORTANT!**
> • SEND USING FRIENDS AND FAMILY  
> • DO NOT SEND ANY NOTES/MESSAGES  
`)
                .setTimestamp()
                .setImage('https://cdn.discordapp.com/attachments/1358739086860357642/1359630191957245962/Konx_Payment.png');

            // Create PayPal button
            const payButton = new ButtonBuilder()
                .setLabel(`Pay ${paymentAmount}€ with PayPal`)
                .setURL(paypalLink)
                .setStyle(ButtonStyle.Link);

            const actionRow = new ActionRowBuilder()
                .addComponents(payButton);

            // Send the PayPal info to the ticket channel
            await channel.send({ 
                content: `${opener.toString()} Your payment details:`,
                embeds: [paypalEmbed],
                components: [actionRow]
            });

            // Send the same info to the user in DM
            await opener.send({ 
                content: `Payment details for your ticket in ${channel.toString()}:`,
                embeds: [paypalEmbed],
                components: [actionRow]
            })
            .then(async () => {
                // Notify the staff member that payment info was sent
                await interaction.editReply({
                    content: `✅ PayPal payment info sent to ${opener.tag} both in the ticket and via DM`,
                    ephemeral: true
                });
            })
            .catch(async (error) => {
                console.error('Error sending PayPal DM:', error);

                // Notify that DM couldn't be sent but channel message was sent
                await interaction.editReply({
                    content: `⚠️ PayPal info sent to the ticket channel, but couldn't send DM to ${opener.tag}. They may have DMs disabled.`,
                    ephemeral: true
                });
            });

            // Clean up
            client.pendingPaymentInfo.delete(interaction.user.id);

            // Log the payment request
            console.log(`PayPal payment request for ${paymentAmount}€ (Product: ${productName}, Qty: ${quantity}) created for ${opener.tag}`);

        } catch (error) {
            console.error('Error processing PayPal payment modal:', error);

            // Ensure we respond appropriately
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            }
        }
    }

    // Handle ticket closing modal
    else if (modalId === 'ticket_close_modal') {
        try {
            await interaction.deferReply();

            // Get closing reason from the modal
            const closeReason = interaction.fields.getTextInputValue('close_reason');

            // Create closing embed
            const closingEmbed = new EmbedBuilder()
                .setTitle('Ticket Closed')
                .setDescription(`This ticket has been closed by ${interaction.user.toString()}`)
                .addFields(
                    { name: 'Reason', value: closeReason }
                )
                .setColor('#8A2BE2')
                .setTimestamp();

            await interaction.editReply({ embeds: [closingEmbed] });

            // Get channel name to extract the user ID who opened the ticket
            const channelName = interaction.channel.name;

            // Check if ticketData is available
            if (!client.ticketData) {
                client.ticketData = new Map();
            }

            // Variables for transcript
            let opener;
            let category;
            let transcriptData;

            // Get ticket data
            const ticketData = client.ticketData.get(interaction.channel.id);

            if (!ticketData) {
                console.log(`Ticket data not found for channel ${interaction.channel.id}. Channel name: ${channelName}`);

                // Try to extract username from channel name
                const usernameMatch = channelName.match(/ticket-(.+)/);
                let openerId = null;

                category = { 
                    label: 'Unknown', 
                    emoji: '❓', 
                    color: '#8A2BE2'
                };

                // Find user by username extracted from channel name
                if (usernameMatch && usernameMatch[1]) {
                    const username = usernameMatch[1];
                    const possibleOpeners = await interaction.guild.members.fetch()
                        .then(members => members.filter(m => m.user.username.toLowerCase() === username.toLowerCase()))
                        .catch(() => null);

                    if (possibleOpeners && possibleOpeners.size > 0) {
                        openerId = possibleOpeners.first().id;
                    }
                }

                if (!openerId) {
                    await interaction.channel.send({
                        content: 'Unable to find ticket data. The transcript will be generated with limited information.'
                    });

                    // Fallback: use the user who closed the ticket
                    openerId = interaction.user.id;
                }

                // Create an opener
                opener = await client.users.fetch(openerId).catch(e => interaction.user);

                await interaction.channel.send({
                    content: 'Generating transcript with limited information...'
                });
            } else {
                // Get the user who opened the ticket from ticket data
                opener = await client.users.fetch(ticketData.openerID).catch(e => interaction.user);
                category = ticketData.category;

                await interaction.channel.send({
                    content: 'Generating transcript...'
                });
            }

            // Generate transcript
            transcriptData = await createTranscript(
                interaction.channel,
                interaction.user,
                closeReason,
                category,
                opener
            );

            if (transcriptData) {
                // Send transcript to log channel and to the user who opened the ticket
                await sendTranscript(
                    client,
                    opener,
                    transcriptData,
                    interaction.channel,
                    interaction.user,
                    closeReason,
                    category
                );

                await interaction.channel.send({
                    content: 'Transcript successfully generated and sent!'
                });
            } else {
                await interaction.channel.send({
                    content: 'Error generating transcript!'
                });
            }

            // Send a message that the channel will be deleted
            await interaction.channel.send({
                content: 'This ticket will be deleted in 5 seconds...'
            });

            // Wait 5 seconds, then delete the channel
            setTimeout(async () => {
                try {
                    await interaction.channel.delete();
                } catch (error) {
                    console.error('Error deleting ticket channel:', error);
                    await interaction.channel.send({
                        content: 'Unable to delete this channel. Please ask an administrator to delete it manually.'
                    });
                }
            }, 5000);

        } catch (error) {
            console.error('Error closing ticket:', error);

            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while closing this ticket.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while closing this ticket.', 
                    ephemeral: true 
                });
            }
        }
    }

    // Handle Amazon Card payment modal
    else if (modalId === 'amazon_payment_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get payment details from modal
            const cardAmount = interaction.fields.getTextInputValue('card_amount');
            const productName = interaction.fields.getTextInputValue('product_name');
            const quantity = interaction.fields.getTextInputValue('quantity');

            // Get the stored panel data
            const panelData = client.pendingPaymentInfo.get(interaction.user.id);
            if (!panelData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing payment data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            const { ticketData, channelId, guildId } = panelData;

            // Get the user who opened the ticket
            const opener = await client.users.fetch(ticketData.openerID);
            const channel = await client.channels.fetch(channelId);

            // Create the Amazon Card embed
            const amazonEmbed = new EmbedBuilder()
                .setColor('#8A2BE2')
                .setTitle('📌 Your Order - Amazon Gift Card')
                .setDescription(`


• <:cash:1378797342022570004> **TOTAL:** \`${cardAmount}€\`  
• <:stock:1378797344467980298> **PRODUCT:** \`${productName}\`  
• <:cart:1378797340298707055> **QUANTITY:** \`${quantity}\`  

‼️ **IMPORTANT!**
> • SEND THE AMAZON GIFT CARD CODE  
> • MAKE SURE THE CARD IS VALID AND NOT USED  
> • CONTACT STAFF FOR CARD SUBMISSION INSTRUCTIONS  
`)
                .setTimestamp()
                .setImage('https://cdn.discordapp.com/attachments/1358739086860357642/1359630191957245962/Konx_Payment.png');

            // Send the Amazon Card info to the ticket channel
            await channel.send({ 
                content: `${opener.toString()} Your Amazon Gift Card payment details:`,
                embeds: [amazonEmbed]
            });

            // Send the same info to the user in DM
            await opener.send({ 
                content: `Amazon Gift Card payment details for your ticket in ${channel.toString()}:`,
                embeds: [amazonEmbed]
            })
            .then(async () => {
                // Notify the staff member that payment info was sent
                await interaction.editReply({
                    content: `✅ Amazon Gift Card payment info sent to ${opener.tag} both in the ticket and via DM`,
                    ephemeral: true
                });
            })
            .catch(async (error) => {
                console.error('Error sending Amazon Card DM:', error);

                // Notify that DM couldn't be sent but channel message was sent
                await interaction.editReply({
                    content: `⚠️ Amazon Gift Card info sent to the ticket channel, but couldn't send DM to ${opener.tag}. They may have DMs disabled.`,
                    ephemeral: true
                });
            });

            // Clean up
            client.pendingPaymentInfo.delete(interaction.user.id);

            // Log the payment request
            console.log(`Amazon Gift Card payment request for ${cardAmount}€ (Product: ${productName}, Qty: ${quantity}) created for ${opener.tag}`);

        } catch (error) {
            console.error('Error processing Amazon Card payment modal:', error);

            // Ensure we respond appropriately
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            }
        }
    }

    // Handle Apple Pay/Gift Card payment modal
    else if (modalId === 'apple_payment_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get payment details from modal
            const paymentAmount = interaction.fields.getTextInputValue('payment_amount');
            const productName = interaction.fields.getTextInputValue('product_name');
            const quantity = interaction.fields.getTextInputValue('quantity');

            // Get the stored panel data
            const panelData = client.pendingPaymentInfo.get(interaction.user.id);
            if (!panelData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing payment data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            const { ticketData, channelId, guildId } = panelData;

            // Get the user who opened the ticket
            const opener = await client.users.fetch(ticketData.openerID);
            const channel = await client.channels.fetch(channelId);

            // Create the Apple Pay/Gift Card embed
            const appleEmbed = new EmbedBuilder()
                .setColor('#8A2BE2')
                .setTitle('📌 Your Order - Apple Pay/Gift Card')
                .setDescription(`


• <:cash:1378797342022570004> **TOTAL:** \`${paymentAmount}€\`  
• <:stock:1378797344467980298> **PRODUCT:** \`${productName}\`  
• <:cart:1378797340298707055> **QUANTITY:** \`${quantity}\`  

‼️ **IMPORTANT!**
> • SEND THE APPLE GIFT CARD CODE  
> • MAKE SURE THE CARD IS VALID AND NOT USED  
> • OR USE APPLE PAY DIRECTLY  
`)
                .setTimestamp()
                .setImage('https://cdn.discordapp.com/attachments/1358739086860357642/1359630191957245962/Konx_Payment.png');

            // Send the Apple Pay info to the ticket channel
            await channel.send({ 
                content: `${opener.toString()} Your Apple Pay/Gift Card payment details:`,
                embeds: [appleEmbed]
            });

            // Send the same info to the user in DM
            await opener.send({ 
                content: `Apple Pay/Gift Card payment details for your ticket in ${channel.toString()}:`,
                embeds: [appleEmbed]
            })
            .then(async () => {
                // Notify the staff member that payment info was sent
                await interaction.editReply({
                    content: `✅ Apple Pay/Gift Card payment info sent to ${opener.tag} both in the ticket and via DM`,
                    ephemeral: true
                });
            })
            .catch(async (error) => {
                console.error('Error sending Apple Pay DM:', error);

                // Notify that DM couldn't be sent but channel message was sent
                await interaction.editReply({
                    content: `⚠️ Apple Pay/Gift Card info sent to the ticket channel, but couldn't send DM to ${opener.tag}. They may have DMs disabled.`,
                    ephemeral: true
                });
            });

            // Clean up
            client.pendingPaymentInfo.delete(interaction.user.id);

            // Log the payment request
            console.log(`Apple Pay/Gift Card payment request for ${paymentAmount}€ (Product: ${productName}, Qty: ${quantity}) created for ${opener.tag}`);

        } catch (error) {
            console.error('Error processing Apple Pay payment modal:', error);

            // Ensure we respond appropriately
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            }
        }
    }

    // Handle Google Pay/Gift Card payment modal
    else if (modalId === 'google_payment_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get payment details from modal
            const paymentAmount = interaction.fields.getTextInputValue('payment_amount');
            const productName = interaction.fields.getTextInputValue('product_name');
            const quantity = interaction.fields.getTextInputValue('quantity');

            // Get the stored panel data
            const panelData = client.pendingPaymentInfo.get(interaction.user.id);
            if (!panelData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing payment data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }

            const { ticketData, channelId, guildId } = panelData;

            // Get the user who opened the ticket
            const opener = await client.users.fetch(ticketData.openerID);
            const channel = await client.channels.fetch(channelId);

            // Create the Google Pay/Gift Card embed
            const googleEmbed = new EmbedBuilder()
                .setColor('#8A2BE2')
                .setTitle('📌 Your Order - Google Pay/Gift Card')
                .setDescription(`


• <:cash:1378797342022570004> **TOTAL:** \`${paymentAmount}€\`  
• <:stock:1378797344467980298> **PRODUCT:** \`${productName}\`  
• <:cart:1378797340298707055> **QUANTITY:** \`${quantity}\`  

‼️ **IMPORTANT!**
> • SEND THE GOOGLE PLAY GIFT CARD CODE  
> • MAKE SURE THE CARD IS VALID AND NOT USED  
> • OR USE GOOGLE PAY DIRECTLY  
`)
                .setTimestamp()
                .setImage('https://cdn.discordapp.com/attachments/1358739086860357642/1359630191957245962/Konx_Payment.png');

            // Send the Google Pay info to the ticket channel
            await channel.send({ 
                content: `${opener.toString()} Your Google Pay/Gift Card payment details:`,
                embeds: [googleEmbed]
            });

            // Send the same info to the user in DM
            await opener.send({ 
                content: `Google Pay/Gift Card payment details for your ticket in ${channel.toString()}:`,
                embeds: [googleEmbed]
            })
            .then(async () => {
                // Notify the staff member that payment info was sent
                await interaction.editReply({
                    content: `✅ Google Pay/Gift Card payment info sent to ${opener.tag} both in the ticket and via DM`,
                    ephemeral: true
                });
            })
            .catch(async (error) => {
                console.error('Error sending Google Pay DM:', error);

                // Notify that DM couldn't be sent but channel message was sent
                await interaction.editReply({
                    content: `⚠️ Google Pay/Gift Card info sent to the ticket channel, but couldn't send DM to ${opener.tag}. They may have DMs disabled.`,
                    ephemeral: true
                });
            });

            // Clean up
            client.pendingPaymentInfo.delete(interaction.user.id);

            // Log the payment request
            console.log(`Google Pay/Gift Card payment request for ${paymentAmount}€ (Product: ${productName}, Qty: ${quantity}) created for ${opener.tag}`);

        } catch (error) {
            console.error('Error processing Google Pay payment modal:', error);

            // Ensure we respond appropriately
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            }
        }
    }

    // Handle Apple Gift Card modal submission
    else if (modalId === 'apple_card_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get card details from modal
            const cardCode = interaction.fields.getTextInputValue('apple_card_code');
            const cardValue = interaction.fields.getTextInputValue('card_value');

            // Validate card value is numeric
            if (isNaN(cardValue) || parseFloat(cardValue) <= 0) {
                await interaction.editReply({
                    content: 'Il valore della carta deve essere un numero valido maggiore di 0.',
                    ephemeral: true
                });
                return;
            }

            // Create embed for the Apple Gift Card submission
            const appleCardEmbed = new EmbedBuilder()
                .setTitle('🍎 Apple Gift Card Ricevuta')
                .setDescription(`**Utente:** ${interaction.user.toString()}\n**Valore:** €${cardValue}\n**Codice:** \`${cardCode}\``)
                .setColor('#007AFF')
                .addFields(
                    { name: 'Data Invio', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
                    { name: 'User ID', value: interaction.user.id, inline: true }
                )
                .setTimestamp()
                .setFooter({ text: 'Easy Services - Apple Gift Card Submission' })
                .setThumbnail(interaction.user.displayAvatarURL());

            // Send to the specified channel (1384656133649862790)
            const targetChannelId = '1384656133649862790';
            try {
                const targetChannel = await client.channels.fetch(targetChannelId);
                await targetChannel.send({ embeds: [appleCardEmbed] });

                // Confirm to user
                await interaction.editReply({
                    content: `✅ La tua Apple Gift Card del valore di €${cardValue} è stata inviata con successo al team. Riceverai conferma a breve nel tuo ticket.`,
                    ephemeral: true
                });

                console.log(`Apple Gift Card submitted by ${interaction.user.tag} - Value: €${cardValue}`);
            } catch (channelError) {
                console.error('Error sending to target channel:', channelError);
                await interaction.editReply({
                    content: '❌ Errore nell\'invio della carta. Contatta lo staff per assistenza.',
                    ephemeral: true
                });
            }

        } catch (error) {
            console.error('Error processing Apple Card modal:', error);

            // Ensure we respond appropriately
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            }
        }
    }

    // Handle Google Play Gift Card modal submission
    else if (modalId === 'google_card_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get card details from modal
            const cardCode = interaction.fields.getTextInputValue('google_card_code');
            const cardValue = interaction.fields.getTextInputValue('card_value');

            // Validate card value is numeric
            if (isNaN(cardValue) || parseFloat(cardValue) <= 0) {
                await interaction.editReply({
                    content: 'Il valore della carta deve essere un numero valido maggiore di 0.',
                    ephemeral: true
                });
                return;
            }

            // Create embed for the Google Play Gift Card submission
            const googleCardEmbed = new EmbedBuilder()
                .setTitle('📱 Google Play Gift Card Ricevuta')
                .setDescription(`**Utente:** ${interaction.user.toString()}\n**Valore:** €${cardValue}\n**Codice:** \`${cardCode}\``)
                .setColor('#4285F4')
                .addFields(
                    { name: 'Data Invio', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
                    { name: 'User ID', value: interaction.user.id, inline: true }
                )
                .setTimestamp()
                .setFooter({ text: 'Easy Services - Google Play Gift Card Submission' })
                .setThumbnail(interaction.user.displayAvatarURL());

            // Send to the specified channel (1384656133649862790)
            const targetChannelId = '1384656133649862790';
            try {
                const targetChannel = await client.channels.fetch(targetChannelId);
                await targetChannel.send({ embeds: [googleCardEmbed] });

                // Confirm to user
                await interaction.editReply({
                    content: `✅ La tua Google Play Gift Card del valore di €${cardValue} è stata inviata con successo al team. Riceverai conferma a breve nel tuo ticket.`,
                    ephemeral: true
                });

                console.log(`Google Play Gift Card submitted by ${interaction.user.tag} - Value: €${cardValue}`);
            } catch (channelError) {
                console.error('Error sending to target channel:', channelError);
                await interaction.editReply({
                    content: '❌ Errore nell\'invio della carta. Contatta lo staff per assistenza.',
                    ephemeral: true
                });
            }

        } catch (error) {
            console.error('Error processing Google Card modal:', error);

            // Ensure we respond appropriately
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            }
        }
    }

    // Handle Amazon Card modal submission
    else if (modalId === 'amazon_card_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });

            // Get card details from modal
            const cardCode = interaction.fields.getTextInputValue('amazon_card_code');
            const cardValue = interaction.fields.getTextInputValue('card_value');

            // Validate card value is numeric
            if (isNaN(cardValue) || parseFloat(cardValue) <= 0) {
                await interaction.editReply({
                    content: 'Il valore della carta deve essere un numero valido maggiore di 0.',
                    ephemeral: true
                });
                return;
            }

            // Create embed for the Amazon Card submission
            const amazonCardEmbed = new EmbedBuilder()
                .setTitle('🎁 Amazon Gift Card Ricevuta')
                .setDescription(`**Utente:** ${interaction.user.toString()}\n**Valore:** €${cardValue}\n**Codice:** \`${cardCode}\``)
                .setColor('#FF9900')
                .addFields(
                    { name: 'Data Invio', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
                    { name: 'User ID', value: interaction.user.id, inline: true }
                )
                .setTimestamp()
                .setFooter({ text: 'Easy Services - Amazon Card Submission' })
                .setThumbnail(interaction.user.displayAvatarURL());

            // Send to the specified channel (1380990576169713814)
            const targetChannelId = '1380990576169713814';
            try {
                const targetChannel = await client.channels.fetch(targetChannelId);
                await targetChannel.send({ embeds: [amazonCardEmbed] });

                // Confirm to user
                await interaction.editReply({
                    content: `✅ La tua Amazon Gift Card del valore di €${cardValue} è stata inviata con successo al team. Riceverai conferma a breve nel tuo ticket.`,
                    ephemeral: true
                });

                console.log(`Amazon Gift Card submitted by ${interaction.user.tag} - Value: €${cardValue}`);
            } catch (channelError) {
                console.error('Error sending to target channel:', channelError);
                await interaction.editReply({
                    content: '❌ Errore nell\'invio della carta. Contatta lo staff per assistenza.',
                    ephemeral: true
                });
            }

        } catch (error) {
            console.error('Error processing Amazon Card modal:', error);

            // Ensure we respond appropriately
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            } else if (interaction.deferred && !interaction.replied) {
                await interaction.editReply({ 
                    content: 'An error occurred while processing your request. Please try again.', 
                    ephemeral: true 
                });
            }
        }
    }
}

// Helper function to handle duration selection
async function handleDurationSelection(interaction, client, productName, durations) {
    try {
        await interaction.deferReply({ ephemeral: true });

        const pendingTicketData = client.pendingBuyTickets.get(interaction.user.id);
        if (!pendingTicketData) {
            await interaction.editReply({ 
                content: 'An error occurred: missing ticket data. Please try again.', 
                ephemeral: true 
            });
            return;
        }

        // Create duration selection dropdown
        const durationSelect = new ActionRowBuilder()
            .addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('duration_select')
                    .setPlaceholder('Select duration')
                    .addOptions(
                        Object.entries(durations).map(([value, data]) => 
                            new StringSelectMenuOptionBuilder()
                                .setLabel(`${data.label} - ${data.price}`)
                                .setDescription(`${productName} for ${data.label}`)
                                .setValue(value)
                        )
                    )
            );

        // Create embed for duration selection
        const durationEmbed = new EmbedBuilder()
            .setTitle(`${productName} - Select Duration`)
            .setDescription(`Please select the duration for your **${productName}** purchase.`)
            .setColor('#8A2BE2')
            .setTimestamp()
            .setFooter({ text: 'Easy Services' });

        // Send the dropdown message
        const durationMessage = await interaction.editReply({
            embeds: [durationEmbed],
            components: [durationSelect],
            ephemeral: true
        });

        // Store product info for later use
        client.pendingBuyTickets.set(interaction.user.id, {
            ...pendingTicketData,
            productName: productName,
            durations: durations,
            messageId: durationMessage.id
        });

        // Wait for user to select duration
        try {
            const durationResponse = await durationMessage.awaitMessageComponent({
                componentType: ComponentType.StringSelect,
                time: 300_000, // 5 minutes to select
            });

            const selectedDuration = durationResponse.values[0];
            const durationData = durations[selectedDuration];

            await durationResponse.update({ 
                content: `Selected: **${productName}** - ${durationData.label} (${durationData.price}). Selecting payment method...`,
                embeds: [],
                components: [],
                ephemeral: true
            });

            await showPaymentMethodSelection(durationResponse, client, productName, durationData);

        } catch (error) {
            if (error.code === 'InteractionCollectorError') {
                await interaction.editReply({ 
                    content: 'The duration selection has timed out. Please try again.',
                    embeds: [],
                    components: []
                });
            } else {
                console.error('Error in duration selection:', error);
                await interaction.editReply({ 
                    content: 'An error occurred while processing your selection. Please try again.',
                    embeds: [],
                    components: []
                });
            }
            client.pendingBuyTickets.delete(interaction.user.id);
        }

    } catch (error) {
        console.error('Error handling duration selection:', error);
        await interaction.editReply({ 
            content: 'An error occurred while processing your request. Please try again.',
            ephemeral: true
        });
        client.pendingBuyTickets.delete(interaction.user.id);
    }
}

// Helper function to show payment method selection
async function showPaymentMethodSelection(interaction, client, productName, durationData = null, quantity = null) {
    try {
        const pendingTicketData = client.pendingBuyTickets.get(interaction.user.id);
        if (!pendingTicketData) {
            await interaction.editReply({ 
                content: 'An error occurred: missing ticket data. Please try again.', 
                ephemeral: true 
            });
            return;
        }

        // Create payment method selection dropdown
        const paymentSelect = new ActionRowBuilder()
            .addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('payment_method_select')
                    .setPlaceholder('Select payment method')
                    .addOptions(
                        new StringSelectMenuOptionBuilder()
                            .setLabel('PayPal')
                            .setDescription('Payment via PayPal')
                            .setValue('paypal')
                            .setEmoji('<:PayPal:1384858542892388413>'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('Apple Pay/Gift Card')
                            .setDescription('Payment via Apple Pay or Apple Gift Card')
                            .setValue('apple')
                            .setEmoji('<:ApplePay:1384858532670738454>'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('Google Pay/Gift Card')
                            .setDescription('Payment via Google Pay or Google Gift Card')
                            .setValue('google')
                            .setEmoji('<:Google:1385649266474745926>')
                    )
            );

        // Create embed for payment method selection
        let description = `You've selected to purchase: **${productName}**`;
        if (durationData) {
            description += `\n**Duration:** ${durationData.label}\n**Price:** ${durationData.price}`;
        }
        if (quantity) {
            description += `\n**Quantity:** ${quantity}`;
        }
        description += '\n\nPlease select your preferred payment method below.';

        const paymentEmbed = new EmbedBuilder()
            .setTitle('Select Payment Method')
            .setDescription(description)
            .setColor('#8A2BE2')
            .setTimestamp()
            .setFooter({ text: 'Easy Services' });

        // Send the dropdown message
        const paymentMessage = await interaction.editReply({
            embeds: [paymentEmbed],
            components: [paymentSelect],
            ephemeral: true
        });

        // Store product info for later use
        const productInfo = {
            product: productName,
            ...(durationData && { duration: durationData.label, price: durationData.price }),
            ...(quantity && { quantity: quantity })
        };

        client.pendingBuyTickets.set(interaction.user.id, {
            ...pendingTicketData,
            ...productInfo
        });

        // Wait for user to select payment method
        try {
            const paymentResponse = await paymentMessage.awaitMessageComponent({
                componentType: ComponentType.StringSelect,
                time: 300_000, // 5 minutes to select
            });

            // Get selected payment method
            const paymentMethod = paymentResponse.values[0];
            let paymentMethodName;
            switch(paymentMethod) {
                case 'paypal':
                    paymentMethodName = 'PayPal';
                    break;
                case 'apple':
                    paymentMethodName = 'Apple Pay/Gift Card';
                    break;
                case 'google':
                    paymentMethodName = 'Google Pay/Gift Card';
                    break;
                default:
                    paymentMethodName = 'Unknown';
            }

            // Store payment method
            pendingTicketData.paymentMethod = paymentMethodName;

            await paymentResponse.update({ 
                content: `Payment method: **${paymentMethodName}**. Creating your ticket...`,
                embeds: [],
                components: [],
                ephemeral: true
            });

            // Add payment method to product info before creating ticket
            productInfo.paymentMethod = paymentMethodName;

            // Create ticket with the custom info including payment method
            const ticketChannel = await createTicket(
                pendingTicketData.guild,
                interaction.user,
                pendingTicketData.category,
                productInfo
            );

            if (!ticketChannel) {
                await interaction.editReply({ 
                    content: 'Unable to create the ticket. Please try again or contact an administrator.',
                    ephemeral: true
                });
                return;
            }

             // Modified: Include payment method in the ticket creation confirmation embed
            const ticketCreatedEmbed = new EmbedBuilder()
                .setTitle('Ticket Created')
                .setDescription(`Your ticket has been created.\n**Payment Method:** ${pendingTicketData.paymentMethod}\nGo to ticket`)
                .setColor('#8A2BE2')
                .setThumbnail(client.config.embedThumbnail);


            const goToTicketButton = new ButtonBuilder()
                .setLabel('Go to Ticket')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://discord.com/channels/${pendingTicketData.guild.id}/${ticketChannel.id}`)
                .setEmoji('🔗');

            const buttonRow = new ActionRowBuilder()
                .addComponents(goToTicketButton);

            // Inform the user that the ticket has been created
            await interaction.editReply({ 
                embeds: [ticketCreatedEmbed],
                components: [buttonRow],
                ephemeral: true
            });

            // Clean up
            client.pendingBuyTickets.delete(interaction.user.id);

        } catch (error) {
            if (error.code === 'InteractionCollectorError') {
                await interaction.editReply({ 
                    content: 'The payment method selection has timed out. Please try again.',
                    embeds: [],
                    components: []
                });
            } else {
                console.error('Error in payment method selection:', error);

                // Handle existing ticket error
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
                        components: [buttonRow]
                    });
                } else {
                    await interaction.editReply({ 
                        content: 'An error occurred while creating the ticket. Please try again.',
                        embeds: [],
                        components: []
                    });
                }
            }

            // Clean up
            client.pendingBuyTickets.delete(interaction.user.id);
        }

    } catch (error) {
        console.error('Error showing payment method selection:', error);
        await interaction.editReply({ 
            content: 'An error occurred while processing your request. Please try again.',
            ephemeral: true
        });
        client.pendingBuyTickets.delete(interaction.user.id);
    }
}

module.exports = {
    handleInteraction
};