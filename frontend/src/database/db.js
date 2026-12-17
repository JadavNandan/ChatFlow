
import { openDB } from "idb";

const DB_NAME = "ChatFlowDB";
const DB_VERSION = 1;

export const dbPromise = openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {

        // Users
        if (!db.objectStoreNames.contains("users")) {
            const userStore = db.createObjectStore("users", {
                keyPath: "id"
            });

            userStore.createIndex("email", "email", {
                unique: true
            });

            userStore.createIndex("username", "username", {
                unique: true
            });
        }

        // Conversations
        if (!db.objectStoreNames.contains("conversations")) {
            const conversationStore = db.createObjectStore(
                "conversations",
                { keyPath: "id" }
            );

            conversationStore.createIndex(
                "updatedAt",
                "updatedAt"
            );

            conversationStore.createIndex(
                "type",
                "type"
            );
        }

        // Messages
        if (!db.objectStoreNames.contains("messages")) {
            const messageStore = db.createObjectStore(
                "messages",
                { keyPath: "id" }
            );

            messageStore.createIndex(
                "conversationId",
                "conversationId"
            );

            messageStore.createIndex(
                "createdAt",
                "createdAt"
            );

            messageStore.createIndex(
                "conversation_createdAt",
                ["conversationId", "createdAt"]
            );
        }

        // Workspaces
        if (!db.objectStoreNames.contains("workspaces")) {
            db.createObjectStore("workspaces", {
                keyPath: "id"
            });
        }

        // Channels
        if (!db.objectStoreNames.contains("channels")) {
            const channelStore = db.createObjectStore("channels", {
                keyPath: "id"
            });

            channelStore.createIndex(
                "workspaceId",
                "workspaceId"
            );
        }

        // Notifications
        if (!db.objectStoreNames.contains("notifications")) {
            const notificationStore = db.createObjectStore(
                "notifications",
                { keyPath: "id" }
            );

            notificationStore.createIndex(
                "userId",
                "userId"
            );

            notificationStore.createIndex(
                "createdAt",
                "createdAt"
            );
        }
    }
});
