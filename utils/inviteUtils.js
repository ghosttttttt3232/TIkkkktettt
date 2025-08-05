const axios = require('axios');

/**
 * Extract invite code from a Discord invite URL
 * @param {string} inviteLink - Discord invite URL or code
 * @returns {string|null} - Extracted invite code or null if invalid
 */
function extractInviteCode(inviteLink) {
    if (!inviteLink) return null;
    
    // If it's already just the code, return it
    if (/^[a-zA-Z0-9]{4,8}$/.test(inviteLink)) {
        return inviteLink;
    }
    
    // Try to extract from discord.gg URLs
    let match = inviteLink.match(/discord\.gg\/([a-zA-Z0-9-]+)/i);
    if (match && match[1]) {
        return match[1];
    }
    
    // Try to extract from discord.com/invite URLs
    match = inviteLink.match(/discord\.com\/invite\/([a-zA-Z0-9-]+)/i);
    if (match && match[1]) {
        return match[1];
    }
    
    // Try to extract from discordapp.com/invite URLs (old format)
    match = inviteLink.match(/discordapp\.com\/invite\/([a-zA-Z0-9-]+)/i);
    if (match && match[1]) {
        return match[1];
    }
    
    return null;
}

/**
 * Get server information from a Discord invite
 * @param {string} inviteLink - Discord invite URL or code
 * @returns {Promise<Object|null>} - Information about the server or null if failed
 */
async function getServerInfoFromInvite(inviteLink) {
    try {
        // Extract the invite code
        const inviteCode = extractInviteCode(inviteLink);
        if (!inviteCode) {
            return null;
        }
        
        // Call Discord API to get invite information
        const response = await axios.get(`https://discord.com/api/v10/invites/${inviteCode}?with_counts=true`);
        
        if (response.status !== 200) {
            return null;
        }
        
        // Extract relevant information from the response
        const data = response.data;
        
        return {
            name: data.guild.name,
            id: data.guild.id,
            memberCount: data.approximate_member_count,
            presenceCount: data.approximate_presence_count,
            icon: data.guild.icon ? `https://cdn.discordapp.com/icons/${data.guild.id}/${data.guild.icon}.png` : null,
            inviteCode: inviteCode,
            channel: data.channel ? {
                name: data.channel.name,
                id: data.channel.id
            } : null
        };
    } catch (error) {
        console.error('Error fetching server info from invite:', error.message);
        return null;
    }
}

module.exports = {
    extractInviteCode,
    getServerInfoFromInvite
};