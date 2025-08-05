const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('../config.js');

/**
 * Creates an HTML transcript of the ticket channel
 * @param {TextChannel} channel - The ticket channel
 * @param {User} closer - The user who closed the ticket
 * @param {String} reason - The reason for closing the ticket
 * @param {Object} category - The ticket category
 * @param {User} opener - The user who opened the ticket
 * @returns {Promise<Object>} - The path to the transcript file and its content
 */
async function createTranscript(channel, closer, reason, category, opener) {
    try {
        // Create transcripts directory if it doesn't exist
        const transcriptDir = path.join(__dirname, '..', 'transcripts');
        if (!fs.existsSync(transcriptDir)) {
            fs.mkdirSync(transcriptDir, { recursive: true });
        }

        // Get all messages from the channel (up to 100)
        const messages = await channel.messages.fetch({ limit: 100 });
        const messageArray = Array.from(messages.values()).reverse();

        // Create HTML for the transcript
        let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Transcript - ${channel.name}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #2c2f33;
            color: #ffffff;
        }
        .header {
            border-left: 4px solid #00008B;
            padding: 10px;
            margin-bottom: 20px;
            background-color: #23272a;
            border-radius: 0 5px 5px 0;
            display: flex;
            align-items: center;
        }
        .header-logo {
            width: 48px;
            height: 48px;
            margin-right: 15px;
            border-radius: 50%;
        }
        .ticket-info {
            margin-bottom: 20px;
            padding: 15px;
            background-color: #23272a;
            border-radius: 5px;
            border-left: 4px solid #00008B;
        }
        .message {
            margin-bottom: 10px;
            padding: 10px;
            background-color: #23272a;
            border-radius: 5px;
        }
        .user-tag {
            color: #00008B;
            font-weight: bold;
        }
        .timestamp {
            color: #7f8c8d;
            font-size: 12px;
        }
        .content {
            margin-top: 5px;
            word-break: break-word;
        }
        .bot-tag {
            background-color: #00ffff;
            color: white;
            padding: 2px 5px;
            border-radius: 3px;
            font-size: 12px;
            margin-left: 5px;
        }
        .system-message {
            background-color: #3a3d41;
            border-left: 4px solid #00008B;
        }
        h1 {
            color: #00008B;
        }
        .avatar {
            border-radius: 50%;
            width: 32px;
            height: 32px;
            margin-right: 10px;
            vertical-align: middle;
        }
        .message-header {
            display: flex;
            align-items: center;
        }
        .embed {
            border-left: 4px solid #00ffff;
            padding: 8px;
            margin-top: 5px;
            background-color: #2f3136;
            border-radius: 0 3px 3px 0;
        }
        .footer {
            margin-top: 20px;
            text-align: center;
            color: #7f8c8d;
            padding: 10px;
            background-color: #23272a;
            border-radius: 5px;
            border-top: 1px solid #00008B;
        }
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
        }
        .info-item {
            margin-bottom: 5px;
        }
        .info-label {
            font-weight: bold;
            color: #00008B;
        }
        .messages-container {
            max-height: 600px;
            overflow-y: auto;
            margin-bottom: 20px;
            padding: 10px;
            background-color: #2f3136;
            border-radius: 5px;
        }
        .feedback-button {
            display: inline-block;
            padding: 10px 15px;
            background-color: #00ffff;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin-top: 10px;
            font-weight: bold;
        }
        .feedback-button:hover {
            background-color: #000066;
        }
    </style>
</head>
<body>
    <div class="header">
        <img src="https://cdn.discordapp.com/attachments/1358739086860357642/1359626257670607020/ChatGPT_Image_5_apr_2025__00_00_51-removebg-preview_1.png?ex=67f82a20&is=67f6d8a0&hm=6b1aae440af84aaf18bb84d878155f42c5716ce78e043b3b00b2476c7943405a&">
        <h1>Easy Services - Transcript</h1>
    </div>

    <div class="ticket-info">
        <h2>Ticket Transcript</h2>
        <p>${channel.name}</p>
        <div class="info-grid">
            <div class="info-item"><span class="info-label">Closed by:</span> ${closer.tag || closer.username}</div>
            <div class="info-item"><span class="info-label">Closing reason:</span> ${reason}</div>
            <div class="info-item"><span class="info-label">Ticket category:</span> ${category?.emoji || '❓'} ${category?.label || 'Unknown'} ${category?.emoji || '❓'}</div>
            <div class="info-item"><span class="info-label">Opened by:</span> ${opener.username}</div>
            <div class="info-item"><span class="info-label">User ID:</span> ${opener.id}</div>
        </div>
        <a href="https://forms.gle/your-form-link-here" class="feedback-button">Submit staff review</a>
    </div>

    <div class="messages-container">`;

        // Add each message to the transcript
        for (const msg of messageArray) {
            const timestamp = new Date(msg.createdTimestamp).toLocaleString();
            const userTag = msg.author.tag;
            const userId = msg.author.id;
            const content = msg.content.replace(/\n/g, '<br>');
            const avatarURL = msg.author.displayAvatarURL({ dynamic: true });

            html += `
        <div class="message ${msg.author.bot ? 'bot-message' : ''}">
            <div class="message-header">
                <img src="${avatarURL}" alt="Avatar" class="avatar">
                <span class="user-tag">${userTag}</span>
                ${msg.author.bot ? '<span class="bot-tag">BOT</span>' : ''}
                <span class="timestamp">${timestamp}</span>
            </div>
            <div class="content">${content || 'No content (possible embed or attachment)'}</div>`;

            // Add embeds if present
            if (msg.embeds.length > 0) {
                for (const embed of msg.embeds) {
                    html += `
            <div class="embed">
                ${embed.title ? `<strong>${embed.title}</strong><br>` : ''}
                ${embed.description ? `${embed.description}<br>` : ''}
            </div>`;
                }
            }

            html += `
        </div>`;
        }

        html += `
    </div>

    <div class="footer">
        <p>Easy Services | ${new Date().toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '')}</p>
    </div>
</body>
</html>`;

        // Save the transcript as an HTML file
        const fileName = `ticket-${opener.username.toLowerCase().replace(/\s+/g, '-')}.html`;
        const filePath = path.join(transcriptDir, fileName);
        fs.writeFileSync(filePath, html);

        return {
            filePath,
            fileName,
            content: html
        };
    } catch (error) {
        console.error('Error creating transcript:', error);
        return null;
    }
}

/**
 * Sends the transcript to a specified channel and the user in DM
 * @param {Client} client - The Discord client
 * @param {User} user - The user who opened the ticket
 * @param {Object} transcriptData - The transcript data
 * @param {TextChannel} channel - The ticket channel
 * @param {User} closer - The user who closed the ticket
 * @param {String} reason - The reason for closing
 * @param {Object} category - The ticket category
 * @returns {Promise<void>}
 */
async function sendTranscript(client, user, transcriptData, channel, closer, reason, category) {
    try {
        if (!transcriptData) return;

        // Create attachment with HTML file
        const attachment = new AttachmentBuilder(transcriptData.filePath, { name: transcriptData.fileName });

        // Create embed for the transcript
        const embed = new EmbedBuilder()
            .setTitle('Easy Services - Transcript')
            .setDescription(`Ticket Transcript\n${channel.name}`)
            .addFields(
                { name: 'Closed By:', value: `${closer.username}`, inline: true },
                { name: 'Reason for Closing:', value: reason, inline: true },
                { name: 'Ticket Category:', value: `${category?.emoji || '❓'} ${category?.label || 'Unknown'} ${category?.emoji || '❓'}`, inline: true },
                { name: 'Opened By:', value: user.username, inline: true },
                { name: 'ID User:', value: user.id, inline: true }

            )
            .setColor('#00ffff')
            .setThumbnail('https://cdn.discordapp.com/attachments/1358739145379414207/1361047180793872434/Screenshot_2025-04-12_230325-removebg-preview.png?ex=67fd5576&is=67fc03f6&hm=a435d70f0aad148787f4d0fb0ebfef2f4817aa31271e84b4b29bca464f66b239&')
            .setTimestamp()
            .setFooter({ text: 'Easy Services', iconURL: client.user.displayAvatarURL() });

        // Get transcript channel by ID
        const transcriptChannelID = config.transcriptChannelId || '1376912012524781712'; // Default channel ID for transcripts
        const transcriptChannel = await client.channels.fetch(transcriptChannelID).catch(e => {
            console.error('Error finding transcript channel:', e);
            return null;
        });

        // Send transcript to specified channel
        if (transcriptChannel) {
            await transcriptChannel.send({
                embeds: [embed],
                files: [attachment]
            });
        }

        // Try to send transcript in DM to the user
        try {
            await user.send({
                content: 'Here is the transcript of your ticket:',
                embeds: [embed],
                files: [attachment]
            });
        } catch (error) {
            console.error('Unable to send DM to user:', error);
            // Don't interrupt the flow if the DM fails
        }

        // Delete temporary file
        fs.unlinkSync(transcriptData.filePath);
    } catch (error) {
        console.error('Error sending transcript:', error);
    }
}

module.exports = {
    createTranscript,
    sendTranscript
};