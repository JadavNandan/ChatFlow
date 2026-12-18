import { addRecord, getRecord, getRecordsByIndex, updateRecord } from "../database/dbOperations";
import { dbPromise } from "../database/db";

// Get all messages of a conversation
export const getConversationMessages = async ({ conversationId }) => {
    const messages = await getRecordsByIndex({ storeName: "messages", indexName: "conversationId", value: conversationId });
    return messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
};

export const getConversationMessagesPage = async ({ conversationId, limit = 30, before = null }) => {
    if (!conversationId) throw new Error("Conversation is required");

    const db = await dbPromise;
    const range = IDBKeyRange.bound(
        [conversationId, ""],
        [conversationId, before ?? "\uffff"],
        false,
        before !== null // exclude the cursor message itself
    );

    const page = [];
    let cursor = await db
        .transaction("messages")
        .store.index("conversation_createdAt")
        .openCursor(range, "prev");

    while (cursor && page.length < limit + 1) {
        page.push(cursor.value);
        cursor = await cursor.continue();
    }

    const hasMore = page.length > limit;
    if (hasMore) page.pop();

    return { messages: page.reverse(), hasMore };
};

// Send and save a message

export const sendMessage = async ({ conversationId, senderId, content, replyTo = null }) => {
    const messageContent = content.trim();

    if (!conversationId || !senderId || !messageContent) {
        throw new Error("Conversation, sender and message are required");
    }

    const conversation = await getRecord({ storeName: "conversations", id: conversationId });

    if (!conversation) throw new Error("Conversation not found");
    if (!conversation.participants.includes(senderId)) {
        throw new Error("You are not a participant in this conversation");
    }

    let replyData = null;

    if (replyTo?.messageId) {
        const originalMessage = await getRecord({
            storeName: "messages",
            id: replyTo.messageId,
        });

        if (!originalMessage || originalMessage.conversationId !== conversationId) {
            throw new Error("Original message not found in this conversation");
        }

        if (originalMessage.isDeleted) {
            throw new Error("Cannot reply to a deleted message");
        }

        replyData = {
            messageId: originalMessage.id,
            content: originalMessage.content,
            senderId: originalMessage.senderId,
        };
    }

    const now = new Date().toISOString();

    const message = {
        id: crypto.randomUUID(),
        conversationId,
        senderId,
        content: messageContent,
        replyTo: replyData,
        createdAt: now,
        updatedAt: now,
    };

    await addRecord({ storeName: "messages", data: message });

    await updateRecord({
        storeName: "conversations",
        id: conversationId,
        updatedData: {
            lastMessage: { messageId: message.id, content: messageContent, senderId, createdAt: now },
            updatedAt: now,
        },
    });

    return message;
};


export const editMessage = async ({ messageId, senderId, content }) => {
    const messageContent = content.trim();

    if (!messageContent) {
        throw new Error("Message cannot be empty");
    }

    const message = await getRecord({
        storeName: "messages",
        id: messageId,
    });

    if (!message) {
        throw new Error("Message not found");
    }

    if (message.senderId !== senderId) {
        throw new Error("You can only edit your own messages");
    }

    if (message.isDeleted) {
        throw new Error("Deleted messages cannot be edited");
    }

    const updatedAt = new Date().toISOString();

    const updatedData = {
        content: messageContent,
        isEdited: true,
        updatedAt,
    };

    await updateRecord({
        storeName: "messages",
        id: messageId,
        updatedData,
    });

    // Update conversation preview if this is the latest message.
    const conversation = await getRecord({
        storeName: "conversations",
        id: message.conversationId,
    });

    const isLastMessage =
        conversation?.lastMessage?.messageId === messageId;

    if (isLastMessage) {
        await updateRecord({
            storeName: "conversations",
            id: message.conversationId,
            updatedData: {
                lastMessage: {
                    ...conversation.lastMessage,
                    content: messageContent,
                    updatedAt,
                    isEdited: true,
                },
                updatedAt,
            },
        });
    }

    return {
        ...message,
        ...updatedData,
    };
};

// Delete an existing message
export const removeMessage = async ({ messageId, senderId }) => {
    const message = await getRecord({ storeName: "messages", id: messageId });

    if (!message) throw new Error("Message not found");
    if (message.senderId !== senderId) throw new Error("You can only delete your own messages");
    if (message.isDeleted) throw new Error("Message is already deleted");

    const deletedAt = new Date().toISOString();
    const updatedData = { content: "", isDeleted: true, deletedAt, updatedAt: deletedAt };

    await updateRecord({ storeName: "messages", id: messageId, updatedData });

    // Replies keep a snapshot of the original text; scrub it so deleted content never resurfaces in a quote
    const conversationMessages = await getConversationMessages({ conversationId: message.conversationId });
    await Promise.all(
        conversationMessages
            .filter((item) => item.replyTo?.messageId === messageId)
            .map((item) => updateRecord({
                storeName: "messages",
                id: item.id,
                updatedData: { replyTo: { ...item.replyTo, content: "", isDeleted: true } },
            }))
    );

    const conversation = await getRecord({ storeName: "conversations", id: message.conversationId });

    const isLastMessage = conversation?.lastMessage?.messageId === messageId;

    if (isLastMessage) {
        const remainingMessages = conversationMessages.map((item) => item.id === messageId ? { ...item, ...updatedData } : item);
        const latestMessage = remainingMessages.filter((item) => !item.isDeleted).at(-1);

        await updateRecord({
            storeName: "conversations",
            id: message.conversationId,
            updatedData: {
                lastMessage: latestMessage ? { messageId: latestMessage.id, content: latestMessage.content, senderId: latestMessage.senderId, createdAt: latestMessage.createdAt } : null,
                updatedAt: deletedAt
            }
        });
    }

    return { ...message, ...updatedData };
};

export const toggleMessageReaction = async ({ messageId, userId, emoji }) => {
    if (!messageId || !userId || !emoji) {
        throw new Error("Message ID, user ID and emoji are required");
    }

    const message = await getRecord({ storeName: "messages", id: messageId });

    if (!message) throw new Error("Message not found");
    if (message.isDeleted) throw new Error("Deleted messages cannot be reacted to");

    const reactions = message.reactions ?? [];
    const existingReaction = reactions.find((reaction) => reaction.userId === userId);

    const updatedReactions = existingReaction
        ? existingReaction.emoji === emoji
            ? reactions.filter((reaction) => reaction.userId !== userId)
            : reactions.map((reaction) => reaction.userId === userId ? { ...reaction, emoji } : reaction)
        : [...reactions, { userId, emoji }];

    await updateRecord({
        storeName: "messages",
        id: messageId,
        updatedData: { reactions: updatedReactions },
    });

    return { ...message, reactions: updatedReactions };
};

export const seedTestMessages = async ({ conversationId, senderIds, count = 120 }) => {
    const start = Date.now() - count * 60000;
    for (let i = 0; i < count; i++) {
        const createdAt = new Date(start + i * 60000).toISOString();
        await addRecord({
            storeName: "messages",
            data: {
                id: crypto.randomUUID(),
                conversationId,
                senderId: senderIds[i % senderIds.length],
                content: `Test message ${i + 1}`,
                replyTo: null,
                createdAt,
                updatedAt: createdAt,
            },
        });
    }
};