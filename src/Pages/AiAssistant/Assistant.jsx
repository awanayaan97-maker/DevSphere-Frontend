


import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { AuthContext } from "../../Context/AuthContext";
import UserAvatar from "../../Components/UserAvatar/UserAvatar";
import Logo from "../../Components/Logo/Logo";
import ThemeToggle from "../../Components/ThemeToggle/ThemeToggle";
import NotificationMenu from "../../Components/NotificationMenu/NotificationMenu";
import ProfileDropdown from "../../Components/ProfileDropdown/ProfileDropdown";
import useApiQuery from "../../hooks/useApiQuery";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./Assistant.css";
import SectionLoader from "../../Components/SectionLoader/SectionLoader";
import { useQueryClient } from "@tanstack/react-query";
import useLoginChecker from "../../hooks/useLoginChecker";
import Alert from "../../Components/Alert/Alert";
import useCallApi from "../../hooks/useCallApi";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import AssistantTypingIndicator from "../../Components/AssistantTypingIndicator/AssistantTypingIndicator";


const modes = [
    { id: "ask", label: "Ask", description: "General programming help" },
    { id: "explain", label: "Explain", description: "Understand code and concepts" },
    { id: "debug", label: "Debug", description: "Find and fix errors" },
    { id: "review", label: "Review", description: "Get feedback on your code" },
];

function Icon({ name, size = 19, strokeWidth = 2, className = "" }) {
    const common = {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": true,
        className: `assistant-ui-icon ${className}`,
    };

    const paths = {
        menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
        plus: <><path d="M12 5v14M5 12h14" /></>,
        message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></>,
        sparkle: <><path d="M12 3.5c1.1 4.8 3.7 7.4 8.5 8.5-4.8 1.1-7.4 3.7-8.5 8.5-1.1-4.8-3.7-7.4-8.5-8.5 4.8-1.1 7.4-3.7 8.5-8.5Z" /><path d="M19 2v4M17 4h4" /></>,
        code: <><path d="m8 8-4 4 4 4m8-8 4 4-4 4M14 5l-4 14" /></>,
        bug: <><path d="M8 8h8v9a4 4 0 0 1-8 0V8ZM9 4l3 3 3-3M4 13h4m8 0h4M5 7l3 2m11-2-3 2M5 19l3-2m11 2-3-2" /></>,
        review: <><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></>,
        send: <><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" /></>,
        chevron: <path d="m9 18 6-6-6-6" />,
        down: <path d="m7 10 5 5 5-5" />,
        close: <><path d="m18 6-12 12M6 6l12 12" /></>,
        panelLeft: (
            <>
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
                <path d="M5.5 8h1M5.5 11h1" />
            </>
        ),
        trash: (
            <>
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
            </>
        ),
    };

    return <svg {...common}>{paths[name] || null}</svg>;
}

function AssistantLogo({ className = "" }) {
    return (
        <svg
            className={`assistant-logo ${className}`}
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
        >
            <path
                d="M24 3.5C26.7 15.2 32.8 21.3 44.5 24C32.8 26.7 26.7 32.8 24 44.5C21.3 32.8 15.2 26.7 3.5 24C15.2 21.3 21.3 15.2 24 3.5Z"
                fill="currentColor"
            />
            <path
                d="M39 3.5C39.8 7 41.5 8.7 45 9.5C41.5 10.3 39.8 12 39 15.5C38.2 12 36.5 10.3 33 9.5C36.5 8.7 38.2 7 39 3.5Z"
                fill="currentColor"
            />
        </svg>
    );
}

function AssistantHeader() {
    return (
        <header className="assistant-global-header">
            <div className="assistant-header-logo">
                <Logo />
            </div>

            <div className="assistant-header-actions">
                <ThemeToggle />
                <NotificationMenu />
                <ProfileDropdown />
            </div>
        </header>
    );
}

function ConversationSidebar({
    routeId,
    isOpen,
    onClose,
    onNewChat,
    onSelectConversation,
    onDeleteClick,
    conversations,
    conversationsLoading
}) {
    return (
        <>
            <div
                className={`assistant-sidebar-backdrop ${isOpen ? "visible" : ""}`}
                onClick={onClose}
                aria-hidden="true"
            />

            <aside className={`assistant-sidebar ${isOpen ? "open" : ""}`}>
                <div className="assistant-sidebar-top">
                    <div className="assistant-sidebar-heading">
                        <div className="assistant-sidebar-logo">
                            <AssistantLogo />
                        </div>

                        <div>
                            <h2>Assistant</h2>
                            <p>Your coding companion</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="assistant-icon-button assistant-sidebar-close"
                        onClick={onClose}
                        aria-label="Close conversations"
                    >
                        <Icon name="close" size={19} />
                    </button>
                </div>

                <button
                    type="button"
                    className="assistant-new-chat-button"
                    onClick={onNewChat}
                >
                    <Icon name="plus" size={19} />
                    <span>New chat</span>
                </button>

                <div className="assistant-history-heading">
                    <span>RECENT</span>
                </div>

                <nav
                    className="assistant-conversation-list"
                    aria-label="Recent conversations"
                >
                    {conversationsLoading ? (
                        <div className="assistant-sidebar-message">
                            <SectionLoader />
                        </div>
                    ) : conversations.length > 0 ? (
                        conversations.map((conversation) => (
                            <div
                                key={conversation._id}
                                className="assistant-conversation-row"
                            >
                                <button
                                    type="button"
                                    className={`assistant-conversation-item ${routeId === conversation._id ? "active" : ""
                                        }`}
                                    onClick={() => onSelectConversation(conversation._id)}
                                >
                                    <Icon name="message" size={17} />
                                    <span>{conversation.title}</span>
                                </button>

                                <button
                                    type="button"
                                    className="assistant-conversation-delete"
                                    onClick={() => onDeleteClick(conversation._id)}
                                    aria-label="Delete conversation"
                                    title="Delete conversation"
                                >
                                    <Icon name="trash" size={15} />
                                </button>
                            </div>
                        ))
                    ) : (
                        null
                    )}
                </nav>

                <div className="assistant-sidebar-footer">
                    <div className="assistant-tip-card">
                        <div className="assistant-tip-icon">
                            <Icon name="sparkle" size={17} />
                        </div>

                        <div>
                            <strong>Your coding companion</strong>
                            <p>Ask, learn, debug, and build with confidence.</p>
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
}

function MobileChatToolbar({
    onOpenSidebar,
    onNewChat,
    isConversation,
}) {
    return (
        <div className="assistant-mobile-toolbar">
            <button
                type="button"
                className="assistant-icon-button"
                onClick={onOpenSidebar}
                aria-label="Open conversations"
            >
                <Icon name="panelLeft" size={22} />
            </button>
            {/* 
            <div className="assistant-mobile-title">
                <AssistantLogo />
                <span>Assistant</span>
            </div> */}

            {/* {isConversation ? (
                <button
                    type="button"
                    className="assistant-icon-button assistant-mobile-new-chat"
                    onClick={onNewChat}
                    aria-label="Start a new chat"
                    title="New chat"
                >
                    <Icon name="plus" size={21} />
                </button>
            ) : (
                <span className="assistant-toolbar-spacer" />
            )} */}
        </div>
    );
}

function WelcomeScreen() {
    return (
        <div className="assistant-welcome">

            <h1>What are we solving today?</h1>

            <p>
                Ask a question, understand a concept, fix a bug, or get feedback
                on your code. Let's figure it out together.
            </p>
        </div>
    );
}

function ConversationMessages({
    conversation,
    user,
    isLoading,
    error,
    isWaitingForResponse
}) {
    const bottomRef = useRef(null);

    useLayoutEffect(() => {
        if (isLoading || error) {
            return;
        }

        bottomRef.current?.scrollIntoView({
            behavior: "instant",
            block: "end"
        });
    }, [conversation, isLoading, error]);


    if (isLoading) {
        return (
            <div className="assistant-message-list">
                <SectionLoader />
            </div>
        );
    }


    if (error) {
        const errorMessage =
            typeof error === "string"
                ? error
                : error?.message || "Unable to load conversation.";

        return (
            <div className="assistant-message-list">
                <div className="assistant-error-message">
                    <p>Unable to load this conversation</p>
                    {/* <span>{errorMessage}</span> */}
                </div>
            </div>
        );
    }

    return (

        <div className="assistant-message-list">
            {conversation.messages.map((message, index) => (
                <div
                    className={`assistant-message-row ${message.role}`}
                    key={`${message.role}-${message.createdAt}-${index}`}
                >
                    {message.role === "assistant" && (
                        <div className="assistant-message-avatar assistant-avatar">
                            <AssistantLogo />
                        </div>
                    )}

                    <div className="assistant-message-body">
                        <div className={`assistant-message-bubble ${message.role}`}>
                            {message.role === "assistant" ? (
                                !message.content && isWaitingForResponse ? (
                                    <AssistantTypingIndicator />
                                ) : (
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            pre({ children }) {
                                                return (
                                                    <div className="assistant-code-block">
                                                        {children}
                                                    </div>
                                                );
                                            },

                                            code({ className, children, ...props }) {
                                                const match = /language-(\w+)/.exec(className || "");
                                                const code = String(children).replace(/\n$/, "");
                                                const isBlock = Boolean(match) || code.includes("\n");

                                                if (isBlock) {
                                                    return (
                                                        <SyntaxHighlighter
                                                            language={match?.[1] || "text"}
                                                            style={oneDark}
                                                            PreTag="div"
                                                            customStyle={{
                                                                margin: 0,
                                                                padding: "16px",
                                                                background: "transparent",
                                                                fontSize: "13px",
                                                            }}
                                                            wrapLongLines
                                                        >
                                                            {code}
                                                        </SyntaxHighlighter>
                                                    );
                                                }

                                                return (
                                                    <code className="assistant-inline-code" {...props}>
                                                        {children}
                                                    </code>
                                                );
                                            }
                                        }}
                                    >
                                        {message.content}
                                    </ReactMarkdown>
                                )
                            ) : (
                                <p>{message.content}</p>
                            )}

                            {message.isIncomplete && (
                                <p className="assistant-incomplete-note">
                                    Response incomplete — this message wasn't saved.
                                </p>
                            )}
                        </div>
                    </div>

                    {message.role === "user" && (
                        <div className="assistant-message-avatar user-avatar">
                            <UserAvatar userData={user} />
                        </div>
                    )}
                </div>
            ))}

            <div ref={bottomRef} />
        </div>

    );
}

function ChatComposer({
    draft,
    setDraft,
    selectedMode,
    setSelectedMode,
    onSend,
    isGenerating,
    onStop
}) {
    const textareaRef = useRef(null);
    const [isModeOpen, setIsModeOpen] = useState(false);

    const activeMode = modes.find(
        (mode) => mode.id === selectedMode
    ) || modes[0];

    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        textarea.style.height = "auto";
        textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
    }, [draft]);

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();

            if (!isGenerating && draft.trim()) {
                onSend();
            }
        }
    };

    return (
        <div className="assistant-composer-area">
            <div className="assistant-composer">
                <textarea
                    ref={textareaRef}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask anything, paste your code, or share an error..."
                    rows={1}
                    maxLength={6000}
                    aria-label="Message DevSphere Assistant"
                />

                <div className="assistant-composer-toolbar">
                    <div className="assistant-composer-mode-wrapper">
                        <button
                            type="button"
                            disabled={isGenerating}
                            className={`assistant-mode-trigger ${isModeOpen ? "active" : ""}`}
                            onClick={() => setIsModeOpen((prev) => !prev)}
                            aria-expanded={isModeOpen}
                            aria-label={`Selected mode: ${activeMode.label}`}
                        >
                            <Icon name="sparkle" size={16} />
                            <span>{activeMode.label}</span>
                            <Icon name="down" size={14} />
                        </button>

                        {isModeOpen && (
                            <div className="assistant-mode-menu">
                                {modes.map((mode) => (
                                    <button
                                        type="button"
                                        key={mode.id}
                                        className={`assistant-mode-option ${selectedMode === mode.id ? "active" : ""}`}
                                        onClick={() => {
                                            setSelectedMode(mode.id);
                                            setIsModeOpen(false);
                                        }}
                                    >
                                        <span className="assistant-mode-option-text">
                                            <strong>{mode.label}</strong>
                                            <small>{mode.description}</small>
                                        </span>

                                        {selectedMode === mode.id && (
                                            <span className="assistant-mode-check">✓</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="assistant-composer-actions">
                        <span className="assistant-character-count">
                            {draft.length}/6000
                        </span>

                        {isGenerating ? (
                            <button
                                type="button"
                                className="assistant-send-button assistant-stop-button"
                                onClick={onStop}
                                title="Stop generating"
                                aria-label="Stop generating"
                            >
                                <Icon name="square" size={15} />
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="assistant-send-button"
                                disabled={!draft.trim()}
                                onClick={onSend}
                                title="Send message"
                                aria-label="Send message"
                            >
                                <Icon name="send" size={17} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <p className="assistant-disclaimer">
                DevSphere Assistant can make mistakes. Verify important information.
            </p>
        </div>
    );
}

export default function CommunityAI() {

    const { user } = useContext(AuthContext);
    const queryClient = useQueryClient();
    const API_URL = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();
    const { data: conversations, isLoading: conversationsLoading } = useApiQuery({
        url: `${API_URL}/api/ai/conversations`,
        type: "GET",
        isAuthorized: true,
        enabled: Boolean(user?._id),
        queryKey: ["conversations", user?._id],
    });

    const { isLoggedIn } = useLoginChecker();
    const { callApi } = useCallApi();
    const location = useLocation();
    const [draft, setDraft] = useState("");
    const [messages, setMessages] = useState([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [streamError, setStreamError] = useState(null);
    const abortControllerRef = useRef(null);
    const [selectedMode, setSelectedMode] = useState("ask");
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [showDeleteAlert, setShowDeleteAlert] = useState(false);
    const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);
    const [confirmDeleteConversation, setConfirmDeleteConversation] = useState(null);
    const [isDeletingConversation, setIsDeletingConversation] = useState(false);
    const routeParts = location.pathname.split("/").filter(Boolean);
    const routeId = routeParts[1];
    const isNewChat = !routeId || routeId === "new";
    const activeConversation = conversations.find(
        (conversation) => conversation._id === routeId
    );
    const isConversation = Boolean(!isNewChat && routeId);

    const {
        data: conversationData,
        isLoading: conversationLoading,
        isPending: conversationPending,
        error: conversationError
    } = useApiQuery({
        url: isConversation
            ? `${API_URL}/api/ai/conversations/${routeId}`
            : "",
        type: "GET",
        isAuthorized: true,
        enabled: Boolean(user?._id && isConversation),
        queryKey: ["conversation", user?._id, routeId],
        staleTime: 1000 * 60 * 2,
        gcTime: 1000 * 60 * 30
    });

    useEffect(() => {
        setDraft("");
        setSelectedMode("ask");
        setIsSidebarOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (isNewChat) {
            setMessages([]);
            return;
        }

        if (conversationData?.messages) {
            setMessages(conversationData.messages);
        }
    }, [isNewChat, routeId, conversationData]);

    useEffect(() => {
        if (!isSidebarOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isSidebarOpen]);

    const startNewChat = () => {
        if (location.pathname !== "/ai/new") {
            navigate("/ai/new");
        }

        setIsSidebarOpen(false);
    };

    const selectConversation = (id) => {
        if (location.pathname !== `/ai/${id}`) {
            navigate(`/ai/${id}`);
        }

        setIsSidebarOpen(false);
    };

    const handleDeleteClick = (conversationId) => {
        setConfirmDeleteConversation(conversationId);
        setShowDeleteAlert(true);
    };

    const handleCloseAlert = () => {
        setShowDeleteAlert(false);
        setConfirmDeleteConversation(null);
    };

    const handleSendMessage = async () => {

        const message = draft.trim();
        if (!message || isGenerating) return;

        setIsWaitingForResponse(true);
        const token = localStorage.getItem("token");
        const controller = new AbortController();
        abortControllerRef.current = controller;

        // Temporary messages
        const userMessage = {
            id: `user-${Date.now()}`,
            role: "user",
            content: message,
            createdAt: new Date().toISOString()
        };

        const assistantMessage = {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: "",
            createdAt: new Date().toISOString()
        };

        setMessages((prev) => [
            ...prev,
            userMessage,
            assistantMessage
        ]);

        setDraft("");
        setIsGenerating(true);
        setStreamError(null);

        let assistantContent = "";
        let generatedTitle = "New conversation";
        let conversationId = null;
        let isCompleted = false;
        let buffer = "";

        // SSE event processor
        const processSSEEvent = (rawEvent) => {

            const data = rawEvent
                .split(/\r?\n/)
                .filter((line) => line.startsWith("data:"))
                .map((line) => line.slice(5).trim())
                .join("\n");

            if (!data) return;

            const event = JSON.parse(data);

            if (event.type === "content") {

                setIsWaitingForResponse(false);
                assistantContent += event.content;

                setMessages((prev) =>
                    prev.map((item) =>
                        item.id === assistantMessage.id
                            ? { ...item, content: assistantContent }
                            : item
                    )
                );
            }

            if (event.type === "title") {
                generatedTitle = event.content || generatedTitle;
            }

            if (event.type === "conversation") {
                conversationId = event.conversationId;
            }

            if (event.type === "done") {
                isCompleted = true;
            }

            if (event.type === "error") {
                throw new Error(event.message || "Something went wrong.");
            }
        };

        try {

            const response = await fetch(
                `${API_URL}/api/ai/new`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                        "Accept": "text/event-stream"
                    },
                    body: JSON.stringify({
                        message,
                        mode: selectedMode
                    }),
                    signal: controller.signal
                }
            );

            if (!response.ok) {

                const errorData = await response.json().catch(() => null);

                throw new Error(
                    errorData?.message || "Unable to generate response."
                );
            }

            if (!response.body) {
                throw new Error("Streaming response is not available.");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {

                const { value, done } = await reader.read();

                buffer += decoder.decode(value || new Uint8Array(), {
                    stream: !done
                });

                // Handle both LF and CRLF line endings
                buffer = buffer.replace(/\r\n/g, "\n");

                let boundary;

                while ((boundary = buffer.indexOf("\n\n")) !== -1) {

                    const rawEvent = buffer.slice(0, boundary);
                    buffer = buffer.slice(boundary + 2);

                    processSSEEvent(rawEvent);
                }

                if (done) break;
            }

            // Process any remaining event
            if (buffer.trim()) {
                processSSEEvent(buffer);
            }

            if (!conversationId) {
                throw new Error("Conversation ID was not received.");
            }

            if (!isCompleted) {
                throw new Error("Conversation stream ended unexpectedly.");
            }

            // Final conversation messages
            const finalMessages = [
                userMessage,
                {
                    ...assistantMessage,
                    content: assistantContent
                }
            ];

            // Update individual conversation cache
            queryClient.setQueryData(
                ["conversation", user?._id, conversationId],
                {
                    conversation: {
                        _id: conversationId,
                        title: generatedTitle
                    },
                    messages: finalMessages
                }
            );

            // Update sidebar conversations cache
            queryClient.setQueryData(
                ["conversations", user?._id],
                (oldData = []) => [
                    {
                        _id: conversationId,
                        title: generatedTitle
                    },
                    ...oldData.filter(
                        (item) => item._id !== conversationId
                    )
                ]
            );

            // Navigate after successful completion
            navigate(`/ai/${conversationId}`);

        }

        catch (error) {

            if (error.name === "AbortError") {

                setMessages((prev) =>
                    prev.map((item) =>
                        item.id === assistantMessage.id
                            ? { ...item, isIncomplete: true }
                            : item
                    )
                );

                return;
            }

            setStreamError(error.message || "Something went wrong.");
        }

        finally {

            if (abortControllerRef.current === controller) {
                abortControllerRef.current = null;
                setIsGenerating(false);
                setIsWaitingForResponse(false);
            }
        }
    };

    const handleContinueConversation = async () => {

        const message = draft.trim();

        if (!message || isGenerating || !routeId) return;

        setIsWaitingForResponse(true);
        setIsGenerating(true);
        setStreamError(null);

        const token = localStorage.getItem("token");

        const controller = new AbortController();
        abortControllerRef.current = controller;

        const userMessage = {
            id: `user-${Date.now()}`,
            role: "user",
            content: message,
            createdAt: new Date().toISOString()
        };

        const assistantMessage = {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: "",
            createdAt: new Date().toISOString()
        };

        setMessages((prev) => [
            ...prev,
            userMessage,
            assistantMessage
        ]);

        setDraft("");

        let assistantContent = "";

        try {

            const response = await fetch(
                `${API_URL}/api/ai/community-chat/${routeId}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                        "Accept": "text/plain"
                    },
                    body: JSON.stringify({
                        message,
                        mode: selectedMode
                    }),
                    signal: controller.signal
                }
            );

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);

                throw new Error(
                    errorData?.message || "Unable to generate response."
                );
            }

            if (!response.body) {
                throw new Error("Streaming response is not available.");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {

                const { value, done } = await reader.read();

                const chunk = decoder.decode(value || new Uint8Array(), {
                    stream: !done
                });

                if (chunk) {
                    setIsWaitingForResponse(false);

                    assistantContent += chunk;

                    setMessages((prev) =>
                        prev.map((item) =>
                            item.id === assistantMessage.id
                                ? { ...item, content: assistantContent }
                                : item
                        )
                    );
                }

                if (done) break;
            }

            // Update existing conversation cache
            queryClient.setQueryData(
                ["conversation", user?._id, routeId],
                (oldData) => ({
                    ...oldData,
                    messages: [
                        ...(oldData?.messages ?? messages),
                        userMessage,
                        {
                            ...assistantMessage,
                            content: assistantContent
                        }
                    ]
                })
            );

        } catch (error) {

            if (error.name === "AbortError") {

                setMessages((prev) =>
                    prev.map((item) =>
                        item.id === assistantMessage.id
                            ? { ...item, isIncomplete: true }
                            : item
                    )
                );

                return;
            }

            setStreamError(error.message || "Something went wrong.");

        } finally {

            if (abortControllerRef.current === controller) {
                abortControllerRef.current = null;
                setIsGenerating(false);
                setIsWaitingForResponse(false);
            }
        }
    };

    const handleStopGeneration = () => {
        abortControllerRef.current?.abort();
    };

    const handleDeleteConversation = async () => {

        const conversationId = confirmDeleteConversation;
        if (!conversationId || isDeletingConversation) return;

        setIsDeletingConversation(true);

        try {
            const token = localStorage.getItem("token");

            const result = await callApi(
                `${import.meta.env.VITE_API_URL}/api/ai/conversations/${conversationId}`,
                "DELETE",
                null,
                token
            );

            if (!result.status) return;

            queryClient.setQueryData(
                ["conversations", user?._id],
                (oldData) =>
                    oldData?.filter(
                        (conversation) => conversation._id !== conversationId
                    ) ?? []
            );

            if (routeId === conversationId) {
                navigate("/ai/new");
            }

            handleCloseAlert();

        } catch (error) {
            console.error("Delete conversation failed:", error);
        } finally {
            setIsDeletingConversation(false);
        }
    };


    if (showDeleteAlert || !isLoggedIn) return <Alert
        title={!isLoggedIn ? "Login Required" : "Delete Conversation"}
        message={!isLoggedIn
            ? "Please log in or create an account to continue"
            : "Are you sure you want to delete this conversation? This action cannot be undone."
        }
        actionText={!isLoggedIn ? "Login Now" : "Delete Conversation"}
        onAction={!isLoggedIn ? () => navigate("/login") : handleDeleteConversation}
        onClose={!isLoggedIn ? () => navigate("/") : handleCloseAlert}
        isLoading={showDeleteAlert && isDeletingConversation}
    />;

    return (
        <section className="assistant-page" aria-label="DevSphere Assistant">
            <AssistantHeader />

            <div className="assistant-app-layout">
                <ConversationSidebar
                    routeId={routeId}
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    onNewChat={startNewChat}
                    onSelectConversation={selectConversation}
                    conversations={conversations}
                    conversationsLoading={conversationsLoading}
                    onDeleteClick={handleDeleteClick}
                />

                <main className="assistant-main">
                    <MobileChatToolbar
                        onOpenSidebar={() => setIsSidebarOpen(true)}
                        onNewChat={startNewChat}
                        isConversation={isConversation}
                    />

                    <div
                        className={`assistant-workspace ${isConversation ? "has-conversation" : "new-chat"
                            }`}
                    >
                        <div className="assistant-messages-area">
                            {isConversation || messages.length > 0 ? (
                                <ConversationMessages
                                    conversation={{ messages }}
                                    user={user}
                                    isLoading={isConversation && conversationPending}
                                    error={isConversation ? conversationError : null}
                                    isWaitingForResponse={isWaitingForResponse}
                                />
                            ) : (
                                <WelcomeScreen />
                            )}
                        </div>

                        <ChatComposer
                            draft={draft}
                            setDraft={setDraft}
                            selectedMode={selectedMode}
                            setSelectedMode={setSelectedMode}
                            onSend={isConversation ? handleContinueConversation : handleSendMessage}
                            isGenerating={isGenerating}
                            onStop={handleStopGeneration}
                        />
                    </div>
                </main>
            </div>
        </section>
    );
}
