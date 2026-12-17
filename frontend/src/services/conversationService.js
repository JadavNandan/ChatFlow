import { addRecord, getAllRecords, getRecordsByIndex } from "../database/dbOperations";

// Get all conversations belonging to the current user
export const getUserConversations = async ({ userId }) => {
    const conversations = await getRecordsByIndex({ storeName: "conversations", indexName: "type", value: "personal" });

    return conversations
        .filter(({ participants }) => participants.includes(userId))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
};

// Get registered users except the currently logged-in user
export const getAvailableUsers = async ({ currentUserId }) => {
    const users = await getAllRecords({ storeName: "users" });

    return users
        .filter(({ id }) => id !== currentUserId)
        .map(({ id, fullName, username, email }) => ({ id, fullName, username, email }));
};

// Create a conversation or return an existing one
export const createPersonalConversation = async ({ currentUserId, otherUserId }) => {
    if (!currentUserId || !otherUserId || currentUserId === otherUserId) {
        throw new Error("Invalid conversation participants");
    }

    const conversations = await getRecordsByIndex({ storeName: "conversations", indexName: "type", value: "personal" });

    const existingConversation = conversations.find(({ participants }) =>
        participants.includes(currentUserId) && participants.includes(otherUserId)
    );

    if (existingConversation) return existingConversation;

    const users = await getAllRecords({ storeName: "users" });
    const otherUser = users.find(({ id }) => id === otherUserId);

    if (!otherUser) throw new Error("User not found");

    const now = new Date().toISOString();
    const conversation = {
        id: crypto.randomUUID(),
        type: "personal",
        participants: [currentUserId, otherUserId],
        createdAt: now,
        updatedAt: now,
        lastMessage: null
    };

    await addRecord({ storeName: "conversations", data: conversation });

    return conversation;
};
