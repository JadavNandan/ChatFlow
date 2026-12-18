
import { IconButton, Menu, MenuItem } from "@mui/material";
import { ChevronLeft, MoreVertical, Paperclip, Pencil, Reply, Search, Send, Smile, Trash2, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import { formatMessageTime } from "../../helperFunctions/dateUtils";
import { isEmojiOnly, quickReactions } from "../../helperFunctions/messageUtils";
import { editMessage, getConversationMessagesPage, removeMessage, sendMessage, toggleMessageReaction } from "../../services/messageService";
import ConfirmDialog from "../common/ConfirmDialog";
import EmojiPicker from "../common/EmojiPicker";

const PAGE_SIZE = 30;

const ChatWindow = ({ conversation, currentUser, onMessageSent, onBack, theme = "light" }) => {
    const [messages, setMessages] = useState([]);
    const [content, setContent] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [editContent, setEditContent] = useState("");
    const [loading, setLoading] = useState(Boolean(conversation?.id));
    const [sending, setSending] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [messageMenu, setMessageMenu] = useState({ anchorEl: null, message: null });
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [reactionPickerMessageId, setReactionPickerMessageId] = useState(null);
    const [replyingTo, setReplyingTo] = useState(null);
    const [highlightedMessageId, setHighlightedMessageId] = useState(null);
    const [hasMore, setHasMore] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const editTextareaRef = useRef(null);
    const messageInputRef = useRef(null);
    const emojiPickerRef = useRef(null);
    const reactionPickerRef = useRef(null);
    const messagesAreaRef = useRef(null);
    const highlightTimerRef = useRef(null);
    const loadingOlderRef = useRef(false);
    const scrollRestoreRef = useRef(null);
    const stickToBottomRef = useRef(true);
    const initialScrollDoneRef = useRef(false);
    // ChatWindow is keyed by conversation id in Dashboard, so this is stable for the instance's lifetime
    const activeConversationIdRef = useRef(conversation?.id);

    const otherUser = conversation?.otherUser;

    useLayoutEffect(() => {
        const container = messagesAreaRef.current;
        if (!container || loading) return;

        const restore = scrollRestoreRef.current;
        if (restore) {
            container.scrollTop = container.scrollHeight - restore.height + restore.top;
            scrollRestoreRef.current = null;
            return;
        }

        if (stickToBottomRef.current) {
            initialScrollDoneRef.current = true;
            container.scrollTop = container.scrollHeight;
        }
    }, [messages, loading]);

    useEffect(() => {
        if (!conversation?.id) return;

        let active = true;

        const loadMessages = async () => {
            try {
                const page = await getConversationMessagesPage({ conversationId: conversation.id, limit: PAGE_SIZE });
                if (active) {
                    setMessages(page.messages);
                    setHasMore(page.hasMore);
                }
            } catch (error) {
                console.error("Failed to load messages:", error);
            } finally {
                if (active) setLoading(false);
            }
        };

        loadMessages();
        return () => { active = false; };
    }, [conversation?.id]);

    useEffect(() => {
        if (!editingId || !editTextareaRef.current) return;

        const textarea = editTextareaRef.current;
        const cursorPosition = textarea.value.length;

        textarea.focus();
        textarea.setSelectionRange(cursorPosition, cursorPosition);
    }, [editingId]);

    useEffect(() => {
        const handleClickOutside = ({ target }) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(target)) {
                setShowEmojiPicker(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        const handleClickOutside = ({ target }) => {
            if (reactionPickerRef.current && !reactionPickerRef.current.contains(target)) {
                setReactionPickerMessageId(null);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const messagesById = useMemo(
        () => new Map(messages.map((item) => [item.id, item])),
        [messages]
    );

    useEffect(() => () => clearTimeout(highlightTimerRef.current), []);

    const handleSend = async (event) => {
        event.preventDefault();
        if (!content.trim() || sending) return;

        setSending(true);

        try {
            const message = await sendMessage({
                conversationId: conversation.id,
                senderId: currentUser.id,
                content,
                replyTo: replyingTo ? { messageId: replyingTo.id } : null,
            });
            stickToBottomRef.current = true;
            setMessages((previous) => [...previous, message]);
            setContent("");
            setReplyingTo(null);
            setShowEmojiPicker(false);
            await onMessageSent();
        } catch (error) {
            console.error("Failed to send message:", error);
        } finally {
            setSending(false);
        }
    };

    const handleReplySelection = () => {
        const message = messageMenu.message;

        if (!message || message.isDeleted) return;

        setReplyingTo(message);
        closeMessageMenu();
    };

    const handleEdit = async (id) => {
        try {
            const updatedMessage = await editMessage({
                messageId: id,
                senderId: currentUser.id,
                content: editContent,
            });

            setMessages((previous) =>
                previous.map((item) =>
                    item.id === id ? updatedMessage : item
                )
            );

            setEditingId(null);
            setEditContent("");
            await onMessageSent();
        } catch (error) {
            console.error("Failed to edit message:", error);
            alert(error.message);
        }
    };

    const handleDelete = ({ message }) => setPendingDelete(message);

    const confirmDelete = async () => {
        if (!pendingDelete || deleting) return;

        setDeleting(true);

        try {
            const deletedMessage = await removeMessage({ messageId: pendingDelete.id, senderId: currentUser.id });
            setMessages((previous) => previous.map((item) => item.id === deletedMessage.id ? deletedMessage : item));
            setPendingDelete(null);
            await onMessageSent();
        } catch (error) {
            console.error("Failed to delete message:", error);
            alert(error.message);
        } finally {
            setDeleting(false);
        }
    };

    const openMessageMenu = ({ event, message }) => setMessageMenu({ anchorEl: event.currentTarget, message });

    const closeMessageMenu = () => setMessageMenu({ anchorEl: null, message: null });

    const handleEditSelection = () => {
        const message = messageMenu.message;
        if (!message) return;
        setEditingId(message.id);
        setEditContent(message.content);
        closeMessageMenu();
    };

    const handleDeleteSelection = () => {
        const message = messageMenu.message;
        if (!message) return;
        closeMessageMenu();
        handleDelete({ message });
    };

    const handleEmojiSelect = ({ emoji }) => {
        if (editingId) {
            const input = editTextareaRef.current;
            const start = input?.selectionStart ?? editContent.length;
            const end = input?.selectionEnd ?? editContent.length;
            const nextContent = `${editContent.slice(0, start)}${emoji}${editContent.slice(end)}`;

            setEditContent(nextContent);
            // setShowEmojiPicker(false);

            requestAnimationFrame(() => {
                input?.focus();
                input?.setSelectionRange(start + emoji.length, start + emoji.length);
            });

            return;
        }

        const input = messageInputRef.current;
        const start = input?.selectionStart ?? content.length;
        const end = input?.selectionEnd ?? content.length;
        const nextContent = `${content.slice(0, start)}${emoji}${content.slice(end)}`;

        setContent(nextContent);
        // setShowEmojiPicker(false);

        requestAnimationFrame(() => {
            input?.focus();
            input?.setSelectionRange(start + emoji.length, start + emoji.length);
        });
    };

    const handleReaction = async ({ messageId, emoji }) => {
        try {
            const updatedMessage = await toggleMessageReaction({ messageId, userId: currentUser.id, emoji });
            setMessages((prev) => prev.map((message) => message.id === messageId ? updatedMessage : message));
        } catch (error) {
            console.error("Failed to update reaction:", error);
        }
    };

    const handleJumpToMessage = async ({ messageId }) => {
        let target = document.getElementById(`message-${messageId}`);

        if (!target) {
            const found = await loadUntilMessage({ messageId });
            if (!found) return;
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            target = document.getElementById(`message-${messageId}`);
            if (!target) return;
        }

        target.scrollIntoView({ behavior: "smooth", block: "center" });
        clearTimeout(highlightTimerRef.current);
        setHighlightedMessageId(messageId);
        highlightTimerRef.current = setTimeout(() => setHighlightedMessageId(null), 1500);
    };

    const mergeOlder = (previous, older) => {
        const existing = new Set(previous.map((item) => item.id));
        return [...older.filter((item) => !existing.has(item.id)), ...previous];
    };

    const loadOlderMessages = async () => {
        if (loadingOlderRef.current || !hasMore || !messages.length) return;

        const conversationId = conversation.id;
        loadingOlderRef.current = true;
        setLoadingOlder(true);

        try {
            const container = messagesAreaRef.current;
            const page = await getConversationMessagesPage({
                conversationId,
                limit: PAGE_SIZE,
                before: messages[0].createdAt,
            });

            if (activeConversationIdRef.current !== conversationId) return;

            scrollRestoreRef.current = container
                ? { height: container.scrollHeight, top: container.scrollTop }
                : null;

            setMessages((previous) => mergeOlder(previous, page.messages));
            setHasMore(page.hasMore);
        } catch (error) {
            console.error("Failed to load older messages:", error);
        } finally {
            loadingOlderRef.current = false;
            setLoadingOlder(false);
        }
    };

    // Used by reply-quote jumps when the original is not loaded yet
    const loadUntilMessage = async ({ messageId }) => {
        if (loadingOlderRef.current) return false;

        const conversationId = conversation.id;
        loadingOlderRef.current = true;
        setLoadingOlder(true);

        try {
            let cursor = messages[0]?.createdAt;
            let more = hasMore;
            let collected = [];
            let found = false;

            while (more && !found && cursor) {
                const page = await getConversationMessagesPage({ conversationId, limit: PAGE_SIZE, before: cursor });
                collected = [...page.messages, ...collected];
                more = page.hasMore;
                cursor = page.messages[0]?.createdAt;
                found = page.messages.some((item) => item.id === messageId);
            }

            if (found && activeConversationIdRef.current === conversationId) {
                setMessages((previous) => mergeOlder(previous, collected));
                setHasMore(more);
            }
            return found;
        } finally {
            loadingOlderRef.current = false;
            setLoadingOlder(false);
        }
    };

    useEffect(() => {
        const container = messagesAreaRef.current;
        if (!loading && hasMore && container && container.scrollHeight <= container.clientHeight) {
            loadOlderMessages();
        }
    // Fill the viewport when the first page is shorter than the container
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading, hasMore, messages.length]);

    if (!conversation) {
        return <main className="chat-panel"><div className="chat-empty-content"><h2>Select a conversation</h2><p>Choose a conversation or start a new chat.</p></div></main>;
    }

    return (
        <main className="chat-panel">
            <header className="chat-header">
                <button className="icon-button" title="Back" onClick={onBack}><ChevronLeft /></button>
                <div className="avatar blue">{otherUser?.fullName?.slice(0, 1).toUpperCase() || "U"}</div>
                <div className="chat-heading"><strong>{otherUser?.fullName || "Unknown user"}</strong><span>@{otherUser?.username || "unknown"}</span></div>
                <button className="icon-button" title="Search messages"><Search /></button>
                <button className="icon-button" title="More options"><MoreVertical /></button>
            </header>
            <div className="older-loading-slot">
                {loadingOlder && <span className="older-loading">Loading older messages...</span>}
            </div>
            <div className="messages-area" ref={messagesAreaRef}
                onScroll={({ currentTarget }) => {
                    if (!initialScrollDoneRef.current) return;

                    const nearBottom = currentTarget.scrollHeight - currentTarget.scrollTop - currentTarget.clientHeight < 80;
                    stickToBottomRef.current = nearBottom;
                    if (!nearBottom && currentTarget.scrollTop < 100) loadOlderMessages();
                }}
            >
                {loading ? <p className="empty-state">Loading messages...</p> : messages.length ?
                    messages.map((message) => {
                        const isOwnMessage = message.senderId === currentUser.id;
                        const isEditing = editingId === message.id;
                        const reply = message.replyTo;
                        const original = reply ? messagesById.get(reply.messageId) : null;
                        const originalDeleted = Boolean(original?.isDeleted ?? reply?.isDeleted);
                        const quoteText = originalDeleted ? "This message was deleted" : original?.content ?? reply?.content;
                        const jumpToReply = () => handleJumpToMessage({ messageId: reply.messageId });

                        return (
                            <div
                                key={message.id}
                                id={`message-${message.id}`}
                                className={`message-bubble ${isOwnMessage ? "own-message" : "other-message"} ${highlightedMessageId === message.id ? "highlighted" : ""}`}
                            >
                                {message.isDeleted ? (<span className="deleted-message">This message was deleted</span>) : isEditing ? (
                                    <div className="message-edit-form">
                                        <textarea
                                            ref={editTextareaRef}
                                            className="message-edit-input"
                                            value={editContent}
                                            onChange={(event) => setEditContent(event.target.value)}
                                            rows={Math.max(2, Math.min(5, editContent.split("\n").length))}
                                        />
                                        <div className="message-edit-actions">
                                            <button type="button" className="edit-save-btn" onClick={() => handleEdit(message.id)}>Save</button>
                                            <button type="button" className="edit-cancel-btn" onClick={() => { setEditingId(null); setEditContent("") }}>Cancel</button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {reply && (
                                            <div
                                                role="button"
                                                tabIndex={0}
                                                className={`message-reply-quote ${originalDeleted ? "is-deleted" : ""}`}
                                                onClick={jumpToReply}
                                                onKeyDown={(event) => {
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        jumpToReply();
                                                    }
                                                }}
                                            >
                                                <strong>{reply.senderId === currentUser.id ? "You" : otherUser?.fullName || "User"}</strong>
                                                <p>{quoteText}</p>
                                            </div>
                                        )}

                                        <div className={`message-content ${isEmojiOnly({ content: message.content }) ? "emoji-only" : ""}`}>
                                            {message.content}
                                        </div>

                                        <div className="message-meta">
                                            <span className="message-time">
                                                {message.isEdited && !message.isDeleted && <em>Edited</em>}
                                                {message.isEdited && " "}
                                                {formatMessageTime({ timestamp: message.createdAt ?? message.timestamp })}
                                            </span>

                                            {isOwnMessage && (
                                                <IconButton className="message-action-button" size="small" onClick={(event) => openMessageMenu({ event, message })}>
                                                    <MoreVertical size={15} />
                                                </IconButton>
                                            )}
                                        </div>

                                        <div className="message-reactions" ref={reactionPickerMessageId === message.id ? reactionPickerRef : null}>
                                            {(message.reactions ?? []).map((reaction) => (
                                                <button key={reaction.userId} type="button" className={`reaction-chip ${reaction.userId === currentUser.id ? "my-reaction" : ""}`} onClick={() => handleReaction({ messageId: message.id, emoji: reaction.emoji })} title={reaction.userId === currentUser.id ? "Remove your reaction" : "Change your reaction"}>{reaction.emoji}</button>
                                            ))}

                                            <button type="button" className="add-reaction-button" title="Add reaction" onClick={() => setReactionPickerMessageId((prev) => prev === message.id ? null : message.id)}
                                            ><Smile size={15} /></button>

                                            {reactionPickerMessageId === message.id && <div className={`quick-reaction-picker ${isOwnMessage ? "own-reaction-picker" : "other-reaction-picker"}`}>
                                                {quickReactions.map((emoji) => <button key={emoji} type="button" onClick={() => handleReaction({ messageId: message.id, emoji })}>{emoji}</button>)}
                                            </div>
                                            }
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })
                    : <div className="chat-empty-content"><div className="welcome-icon"><Send size={30} /></div><h2>Start a conversation</h2><p>Send your first message to {otherUser?.fullName || "this user"}.</p></div>}
            </div>

            <div className="composer-wrapper" ref={emojiPickerRef}>
                {showEmojiPicker && <div className="emoji-picker-container"><EmojiPicker onEmojiSelect={handleEmojiSelect} theme={theme} /></div>}

                {replyingTo && (
                    <div className="reply-preview">
                        <div className="reply-preview-content">
                            <strong>
                                Replying to {replyingTo.senderId === currentUser.id ? "yourself" : otherUser?.fullName || "User"}
                            </strong>
                            <p>{replyingTo.content}</p>
                        </div>

                        <button type="button" onClick={() => setReplyingTo(null)} title="Cancel reply">
                            <X size={16} />
                        </button>
                    </div>
                )}

                <form className="message-composer" onSubmit={handleSend}>
                    <button type="button" className="icon-button" title="Attachments"><Paperclip /></button>
                    <input ref={messageInputRef} value={content} onChange={({ target }) => setContent(target.value)} placeholder="Type a message..." />
                    <button type="button" className="icon-button" title="Emoji" onClick={() => setShowEmojiPicker((prev) => !prev)}><Smile /></button>
                    <button type="submit" className="send-button" disabled={!content.trim() || sending} title="Send message"><Send size={18} /></button>
                </form>
            </div>

            <ConfirmDialog open={Boolean(pendingDelete)} title="Delete message?" message="Are you sure you want to delete this message? This action cannot be undone." confirmText="Delete" onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} loading={deleting} />

            <Menu
                anchorEl={messageMenu.anchorEl}
                open={Boolean(messageMenu.anchorEl)}
                onClose={closeMessageMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{
                    paper: {
                        sx: {
                            width: "105px",
                            minWidth: "105px",
                            borderRadius: "6px",
                            padding: "2px",
                            backgroundColor: "var(--cf-surface)",
                            color: "var(--cf-text)",
                            border: "1px solid var(--cf-border)",
                            boxShadow: "var(--cf-shadow)",
                            "& .MuiList-root": { padding: 0 }
                        }
                    }
                }}
                sx={{
                    "& .MuiMenuItem-root": {
                        minHeight: "27px",
                        height: "27px",
                        padding: "0 6px",
                        gap: "6px",
                        borderRadius: "4px",
                        fontFamily: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
                        fontSize: "11px",
                        lineHeight: 1,
                        color: "var(--cf-text)"
                    }
                }}
            >
                <MenuItem onClick={handleReplySelection}><Reply size={13} />Reply</MenuItem>
                <MenuItem onClick={handleEditSelection}><Pencil size={13} />Edit</MenuItem>
                <MenuItem onClick={handleDeleteSelection} sx={{ color: "#dc2626" }}><Trash2 size={13} />Delete</MenuItem>
            </Menu>
        </main>
    );
};

export default ChatWindow;
