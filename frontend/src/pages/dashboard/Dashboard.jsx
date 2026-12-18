
import { BriefcaseBusiness, LogOut, MessageCircle, Moon, Settings, Sun, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import ChatWindow from "../../components/dashboard/ChatWindow";
import ConversationList from "../../components/dashboard/ConversationList";
import { createPersonalConversation, getAvailableUsers, getUserConversations } from "../../services/conversationService";
import "./Dashboard.css";

const THEME_STORAGE_KEY = "chatflow-theme";
const selectedConversationKey = (userId) => `chatflow-selected-conversation:${userId}`;

const getInitialTheme = () => {
    if (typeof window === "undefined") return "light";
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

// sessionStorage: the open chat survives a refresh but is forgotten when the tab is closed
const readStoredSelectedId = (userId) => {
    if (typeof window === "undefined" || !userId) return null;
    return window.sessionStorage.getItem(selectedConversationKey(userId));
};

const writeStoredSelectedId = (userId, conversationId) => {
    if (typeof window === "undefined" || !userId) return;
    const key = selectedConversationKey(userId);
    if (conversationId) window.sessionStorage.setItem(key, conversationId);
    else window.sessionStorage.removeItem(key);
};

const Dashboard = ({ user, onLogout }) => {
    const [users, setUsers] = useState([]);
    const [conversations, setConversations] = useState([]);
    const [selectedId, setSelectedId] = useState(() => readStoredSelectedId(user.id));
    const [activeSection, setActiveSection] = useState("chats");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [theme, setTheme] = useState(getInitialTheme);

    const formatConversations = useCallback((records, userList) => records.map((conversation) => ({
        ...conversation,
        otherUser: userList.find(({ id }) => conversation.participants.find((participantId) => participantId !== user.id) === id)
    })), [user.id]);

    const selectConversation = useCallback((conversationId) => {
        setSelectedId(conversationId);
        writeStoredSelectedId(user.id, conversationId);
    }, [user.id]);

    const refreshConversations = useCallback(async () => {
        const records = await getUserConversations({ userId: user.id });
        setConversations(formatConversations(records, users));
    }, [user.id, users, formatConversations]);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        document.body.setAttribute("data-theme", theme);
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }, [theme]);

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const [availableUsers, records] = await Promise.all([
                    getAvailableUsers({ currentUserId: user.id }),
                    getUserConversations({ userId: user.id })
                ]);

                setUsers(availableUsers);
                setConversations(formatConversations(records, availableUsers));

                const storedId = readStoredSelectedId(user.id);
                const restoredId = records.some(({ id }) => id === storedId) ? storedId : null;
                setSelectedId(restoredId);
                writeStoredSelectedId(user.id, restoredId);
            } catch (error) {
                setError(error.message || "Unable to load dashboard");
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [user.id, formatConversations]);

    const handleStartChat = async (otherUser) => {
        try {
            setError("");
            const conversation = await createPersonalConversation({ currentUserId: user.id, otherUserId: otherUser.id });
            const records = await getUserConversations({ userId: user.id });

            setConversations(formatConversations(records, users));
            selectConversation(conversation.id);
        } catch (error) {
            setError(error.message || "Unable to start conversation");
        }
    };

    const handleMessageSent = async () => {
        try {
            await refreshConversations();
        } catch (error) {
            setError(error.message || "Unable to refresh conversations");
        }
    };

    const toggleTheme = () => {
        setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    };

    const handleChats = (type) => {
        setActiveSection(type);
        if (type === "chats") setSelectedId(null)
    };

    const selectedConversation = conversations.find(({ id }) => id === selectedId) || null;

    if (loading) return <div className="dashboard-loading" data-theme={theme}>Loading ChatFlow...</div>;

    return (
        <div className="chatflow-layout" data-theme={theme}>
            <aside className="main-sidebar">
                <div className="brand-logo">C</div>
                <button className={`nav-icon ${activeSection === "chats" ? "active" : ""}`} onClick={() => handleChats("chats")} title="Chats"><MessageCircle /></button>
                <button className={`nav-icon ${activeSection === "groups" ? "active" : ""}`} onClick={() => handleChats("groups")} title="Groups"><Users /></button>
                <button className={`nav-icon ${activeSection === "workspaces" ? "active" : ""}`} onClick={() => handleChats("workspaces")} title="Workspaces"><BriefcaseBusiness /></button>
                <div className="sidebar-bottom">
                    <button className={`nav-icon theme-toggle ${theme === "dark" ? "active" : ""}`} onClick={toggleTheme} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
                        {theme === "dark" ? <Sun /> : <Moon />}
                    </button>
                    <button className="nav-icon" title="Settings"><Settings /></button>
                    <button className="nav-icon logout-icon" onClick={() => { selectConversation(null); onLogout(); }} title="Logout"><LogOut /></button>
                </div>
            </aside>

            {activeSection === "chats" ? (
                <>
                    <ConversationList conversations={conversations} users={users} selectedId={selectedId} onSelect={selectConversation} onStartChat={handleStartChat} />
                    {selectedConversation ? (
                        <ChatWindow key={selectedConversation?.id} conversation={selectedConversation} currentUser={user} onMessageSent={handleMessageSent} onBack={() => selectConversation(null)} theme={theme} />
                    ) : (
                        <main className="chat-panel">
                            <div className="chat-empty-content">
                                <div className="welcome-mark"><MessageCircle strokeWidth={2.25} /></div>
                                <h2>Your conversations live here</h2>
                                <p>Pick someone from Messages, or tap + to start a new chat. Replies, reactions, and edits stay in flow.</p>
                                <div className="chat-empty-hints">
                                    <span className="chat-empty-hint">Search people instantly</span>
                                    <span className="chat-empty-hint">React with emoji</span>
                                    <span className="chat-empty-hint">Switch light / dark</span>
                                </div>
                            </div>
                        </main>
                    )}
                </>
            ) : (
                <main className="chat-panel"><div className="chat-empty-content"><h2>{activeSection === "groups" ? "Groups" : "Workspaces"}</h2><p>This section will be implemented in a future milestone.</p></div></main>
            )}

            {error && <div className="dashboard-error">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
        </div>
    );
};

export default Dashboard;
