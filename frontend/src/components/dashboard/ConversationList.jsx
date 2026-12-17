
import { Plus, Search, X } from "lucide-react";
import { useState } from "react";

const ConversationList = ({ conversations, users, selectedId, onSelect, onStartChat }) => {
    const [search, setSearch] = useState("");
    const [showUsers, setShowUsers] = useState(false);

    const filteredConversations = conversations.filter(({ otherUser }) => otherUser?.fullName.toLowerCase().includes(search.toLowerCase()) || otherUser?.username.toLowerCase().includes(search.toLowerCase()));

    const filteredUsers = users.filter(({ fullName, username }) => `${fullName} ${username}`.toLowerCase().includes(search.toLowerCase()));

    const handleStartChat = async (otherUser) => {
        await onStartChat(otherUser);
        setShowUsers(false);
        setSearch("");
    };

    return (
        <section className="conversation-panel">
            <header className="conversation-header">
                <div><h2>Messages</h2><p>Stay connected with your team</p></div>
                <button className="icon-button" onClick={() => { setShowUsers(true); setSearch(""); }} title="New chat"><Plus /></button>
            </header>

            <div className="search-box"><Search size={17} /><input value={search} onChange={({ target }) => setSearch(target.value)} placeholder={showUsers ? "Search users..." : "Search conversations..."} /></div>

            {showUsers ? (
                <div className="conversation-list">
                    <div className="list-heading"><strong>Start a new chat</strong><button className="icon-button" onClick={() => setShowUsers(false)}><X size={18} /></button></div>
                    {filteredUsers.map((otherUser) => (
                        <button key={otherUser.id} className="conversation-item" onClick={() => handleStartChat(otherUser)}>
                            <div className="avatar blue">{otherUser.fullName?.slice(0, 1).toUpperCase()}</div>
                            <div className="conversation-info"><div className="conversation-name-row"><strong>{otherUser.fullName}</strong></div><p>@{otherUser.username}</p></div>
                        </button>
                    ))}
                    {!filteredUsers.length && <p className="empty-state">No other registered users found.</p>}
                </div>
            ) : (
                <div className="conversation-list">
                    {filteredConversations.map(({ id, otherUser, lastMessage, updatedAt }) => (
                        <button key={id} className={`conversation-item ${selectedId === id ? "selected" : ""}`} onClick={() => onSelect(id)}>
                            <div className="avatar blue">{otherUser?.fullName?.slice(0, 1).toUpperCase() || "U"}</div>
                            <div className="conversation-info">
                                <div className="conversation-name-row"><strong>{otherUser?.fullName || "Unknown user"}</strong><span>{new Date(updatedAt).toLocaleDateString()}</span></div>
                                <p>{lastMessage?.content || "Start a conversation"}</p>
                            </div>
                        </button>
                    ))}
                    {!filteredConversations.length && <p className="empty-state">No conversations yet. Click + to start one.</p>}
                </div>
            )}
        </section>
    );
};

export default ConversationList;
