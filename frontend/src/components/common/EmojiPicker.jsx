
import EmojiPickerLibrary, { Theme } from "emoji-picker-react";

const EmojiPicker = ({ onEmojiSelect, theme = "light" }) => {
    const handleEmojiClick = (emojiData) => onEmojiSelect({ emoji: emojiData.emoji });

    return (
        <EmojiPickerLibrary
            onEmojiClick={handleEmojiClick}
            width={320}
            height={400}
            searchPlaceholder="Search emoji..."
            theme={theme === "dark" ? Theme.DARK : Theme.LIGHT}
            previewConfig={{ showPreview: false }}
        />
    );
};

export default EmojiPicker;
