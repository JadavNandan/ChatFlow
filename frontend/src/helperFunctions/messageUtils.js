const emojiOnlyRegex = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\uFE0F|\u200D|\s)+$/u;

export const isEmojiOnly = ({ content }) => {
    const trimmedContent = content?.trim();
    return Boolean(trimmedContent && emojiOnlyRegex.test(trimmedContent));
};

export const quickReactions = ["❤️", "😂", "👍", "😮", "😢", "🙏"];