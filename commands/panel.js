const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const config = require('../config.js');

module.exports = {
    data: {
        name: 'panel'
    },
    async execute(message, args, client) {
        // Check for permissions
        if (!message.member.permissions.has('ManageChannels')) {
            return message.reply({ content: 'You do not have permission to use this command!', ephemeral: true });
        }

        try {
            // Create the main embed
            const embed = new EmbedBuilder()
                .setTitle('Easy Services - Ticket')
                .setDescription('Welcome to Easy Services ticket panel! Please select the type of ticket that best suits your needs from the menu below.')
                .setColor('#8A2BE2')
                .setTimestamp()
                .setFooter({ text: 'Easy Services - Ticket System', iconURL: message.guild.iconURL() })
                .setImage('https://cdn.discordapp.com/attachments/1384656066456850442/1387442778543489085/ChatGPT_Image_4_giu_2025_15_43_44.png?ex=685d5c47&is=685c0ac7&hm=393f2e8522a96d70ce63cc93549f25ccbc423bfeaaa96ce0bc9a108815eb8a3e&');

            // Create a select menu (dropdown) for ticket categories
            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId('ticket_category_select')
                .setPlaceholder('Select a ticket category')
                .setMinValues(1)
                .setMaxValues(1);

            // Add options for each category
            for (const category of config.categories) {
                // Different descriptions based on category type
                let description = `Open a ${category.label} ticket`;

                // Special description for Reset option
                if (category.isReset) {
                    description = 'Reset the selection (no ticket created)';
                }

                selectMenu.addOptions({
                    label: category.label,
                    value: category.id,
                    emoji: category.emoji,
                    description: description
                });
            }

            // Create a row with the select menu
            const row = new ActionRowBuilder()
                .addComponents(selectMenu);

            // Get the target channel (you can modify this to get channel from arguments)
            const targetChannelId = config.ticketPanelChannelId || '1358811812983738408'; // Use config or fallback
            const targetChannel = message.guild.channels.cache.get(targetChannelId);

            await message.channel.send({ embeds: [embed], components: [row] });
            await message.delete().catch(e => console.error('Could not delete command message:', e));
        } catch (error) {
            console.error('Error in panel command:', error);
            return message.reply({ content: 'There was an error creating the ticket panel!', ephemeral: true });
        }
    }
};