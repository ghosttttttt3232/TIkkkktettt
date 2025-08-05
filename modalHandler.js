
const { 
    EmbedBuilder, 
    PermissionsBitField, 
    ActionRowBuilder, 
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    ComponentType
} = require('discord.js');
const { createTicket } = require('../utils/ticketUtils');
const { createTranscript, sendTranscript } = require('../utils/transcriptUtils');

async function handleInteraction(interaction, client) {
    const modalId = interaction.customId;
    
    if (modalId === 'buy_ticket_modal') {
        try {
            await interaction.deferReply({ ephemeral: true });
            
            const product = interaction.fields.getTextInputValue('product');
            
            const pendingTicketData = client.pendingBuyTickets.get(interaction.user.id);
            if (!pendingTicketData) {
                await interaction.editReply({ 
                    content: 'An error occurred: missing ticket data. Please try again.', 
                    ephemeral: true 
                });
                return;
            }
            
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
                                .setEmoji('💳')
                        )
                );
            
            const paymentEmbed = new EmbedBuilder()
                .setTitle('Select Payment Method')
                .setDescription(`You've selected to purchase: **${product}**\n\nWe only accept PayPal as payment method. Please confirm below.`)
                .setColor('#FF0000')
                .setTimestamp()
                .setFooter({ text: 'Easy Services' });
            
            client.pendingBuyTickets.get(interaction.user.id).product = product;
            
            const paymentMessage = await interaction.editReply({
                embeds: [paymentEmbed],
                components: [paymentSelect],
                ephemeral: true
            });
            
            try {
                const paymentResponse = await paymentMessage.awaitMessageComponent({
                    componentType: ComponentType.StringSelect,
                    time: 300_000,
                });
                
                const paymentMethod = paymentResponse.values[0];
                const paymentMethodName = 'PayPal';
                
                pendingTicketData.paymentMethod = paymentMethodName;
                
                await paymentResponse.update({ 
                    content: `Payment method: **PayPal**. Creating your ticket...`,
                    embeds: [],
                    components: [],
                    ephemeral: true
                });
                
                const ticketChannel = await createTicket(
                    pendingTicketData.guild,
                    interaction.user,
                    pendingTicketData.category,
                    {
                        product: product,
                        paymentMethod: paymentMethodName
                    }
                );
                
                if (!ticketChannel) {
                    await interaction.editReply({ 
                        content: 'Unable to create the ticket. Please try again or contact an administrator.',
                        ephemeral: true
                    });
                    return;
                }
                
                await interaction.editReply({ 
                    content: `Your ticket has been created: ${ticketChannel}`,
                    ephemeral: true
                });
                
                client.pendingBuyTickets.delete(interaction.user.id);
                
            } catch (error) {
                if (error.code === 'InteractionCollectorError') {
                    await interaction.editReply({ 
                        content: 'The payment method selection has timed out. Please try again.',
                        embeds: [],
                        components: [],
                        ephemeral: true
                    });
                } else {
                    console.error('Error in payment method selection:', error);
                    await interaction.editReply({ 
                        content: 'An error occurred while creating the ticket. Please try again.',
                        embeds: [],
                        components: [],
                        ephemeral: true
                    });
                }
                
                client.pendingBuyTickets.delete(interaction.user.id);
            }
            
        } catch (error) {
            console.error('Error processing buy ticket modal:', error);
            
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

module.exports = {
    handleInteraction
};
