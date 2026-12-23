
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import { AuthContext } from "../../Context/AuthContext";
import useCallApi from "../../hooks/useCallApi";
import UserAvatar from "../UserAvatar/UserAvatar";
import AskAiButton from "../AskAiButton/AskAiButton";
import AssistantTypingIndicator from "../AssistantTypingIndicator/AssistantTypingIndicator";
import "./ArticleAIChat.css";

const API_URL = import.meta.env.VITE_API_URL;
const token = localStorage.getItem("token");

const QUICK_OPTIONS = [
    { key: "summary", label: "Summarize this article", icon: "fa-align-left" },
    { key: "keyPoints", label: "What are the main points?", icon: "fa-list-check" },
    { key: "simple", label: "Explain in simple words", icon: "fa-lightbulb" },
    { key: "example", label: "Give me a simple example", icon: "fa-code" },
    { key: "prerequisites", label: "What should I know first?", icon: "fa-book-open" },
    { key: "quiz", label: "Quiz me on this article", icon: "fa-circle-question" },
];

export default function ArticleAIChat({
    articleId,
    isOpen,
    onClose,
    messages,
    setMessages,
}) {


    const { user } = useContext(AuthContext);
    const userData = user;
    const userId = userData?._id || userData?.id;

    const { error, setError } = useCallApi();

    const [input, setInput] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);

    const messagesEndRef = useRef(null);
    const messagesRef = useRef(messages);
    const requestLockRef = useRef(false);
    const articleIdRef = useRef(articleId);
    const abortControllerRef = useRef(null);

    useEffect(() => {
        messagesRef.current = messages;
    }, [messages]);

    useEffect(() => {

        articleIdRef.current = articleId;
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;
        requestLockRef.current = false;
        messagesRef.current = [];

        setMessages([]);
        setInput("");
        setError(null);
        setIsGenerating(false);

        return () => {
            abortControllerRef.current?.abort();
        };
    }, [articleId, setMessages, setError]);

    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "end"
            });
        }
    }, [messages, isGenerating, isOpen]);

    const clearError = useCallback(() => {
        setError(null);
    }, [setError]);

    const sendMessage = useCallback(async ({ query, option = "", label }) => {
        if (
            !isOpen ||
            !articleId ||
            requestLockRef.current
        ) {
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setError("Please login to use AI assistant");
            return;
        }

        if (!query.trim() && !option) {
            setError("Please select an option or enter a question.");
            return;
        }

        if (query.length > 300) {
            setError("Question cannot exceed 300 characters.");
            return;
        }

        const history = messagesRef.current
            .filter((message) => message.complete !== false)
            .slice(-5)
            .map(({ role, content }) => ({
                role: role === "assistant" ? "model" : "user",
                content
            }));

        const userMessageId = crypto.randomUUID();
        const assistantMessageId = crypto.randomUUID();

        const userMessage = {
            id: userMessageId,
            role: "user",
            content: label || query,
            complete: false
        };

        const assistantMessage = {
            id: assistantMessageId,
            role: "assistant",
            content: "",
            complete: false
        };

        const updatedMessages = [
            ...messagesRef.current,
            userMessage,
            assistantMessage
        ];

        messagesRef.current = updatedMessages;
        setMessages(updatedMessages);

        requestLockRef.current = true;
        setIsGenerating(true);
        setError(null);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
            const response = await fetch(
                `${API_URL}/api/ai/article-ai/${articleId}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        query,
                        history,
                        option
                    }),
                    signal: controller.signal
                }
            );

            if (!response.ok) {
                const errorData = await response.json();

                throw new Error(
                    errorData?.message || "AI is temporarily unavailable."
                );
            }

            if (!response.body) {
                throw new Error("Streaming response is not available.");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();

                if (done) break;

                if (
                    controller.signal.aborted ||
                    articleIdRef.current !== articleId
                ) {
                    break;
                }

                const chunk = decoder.decode(value, {
                    stream: true
                });

                if (!chunk) continue;

                const updated = messagesRef.current.map((message) =>
                    message.id === assistantMessageId
                        ? {
                            ...message,
                            content: message.content + chunk
                        }
                        : message
                );

                messagesRef.current = updated;
                setMessages(updated);
            }

            const remaining = decoder.decode();

            if (
                remaining &&
                !controller.signal.aborted &&
                articleIdRef.current === articleId
            ) {
                const updated = messagesRef.current.map((message) =>
                    message.id === assistantMessageId
                        ? {
                            ...message,
                            content: message.content + remaining
                        }
                        : message
                );

                messagesRef.current = updated;
                setMessages(updated);
            }

            if (
                !controller.signal.aborted &&
                articleIdRef.current === articleId
            ) {
                const completedMessages = messagesRef.current.map((message) =>
                    message.id === userMessageId ||
                        message.id === assistantMessageId
                        ? { ...message, complete: true }
                        : message
                );

                messagesRef.current = completedMessages;
                setMessages(completedMessages);
            }
        } catch (err) {
            if (err.name !== "AbortError") {
                if (articleIdRef.current === articleId) {
                    setError(
                        err?.message || "Something went wrong. Please try again."
                    );
                }
            }
        } finally {
            if (abortControllerRef.current === controller) {
                abortControllerRef.current = null;
                requestLockRef.current = false;

                if (articleIdRef.current === articleId) {
                    setIsGenerating(false);
                }
            }
        }
    }, [articleId, isOpen, setError, setMessages]);

    const handleQuickOption = (option) => {
        sendMessage({
            query: "",
            option: option.key,
            label: option.label
        });
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const text = input.trim();
        if (!text || isGenerating || text.length > 300) return;

        setInput("");
        sendMessage({
            query: text,
            option: "",
            label: text
        });
    };

    const handleStop = () => {
        abortControllerRef.current?.abort();
    };

    const handleClose = () => {
        if (!isGenerating) {
            onClose?.();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="article-ai-backdrop" onMouseDown={(event) => {
            if (event.target === event.currentTarget) handleClose();
        }}>
            <section
                className="article-ai-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="article-ai-title"
            >
                <header className="article-ai-header">
                    <div className="article-ai-brand">
                        <AskAiButton className="article-ai-brand-logo" />

                        <div>
                            <h2 id="article-ai-title">Article Assistant</h2>
                            <p>Understand this article better</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="article-ai-close"
                        onClick={handleClose}
                        disabled={isGenerating}
                        aria-label="Close assistant"
                    >
                        <i className="fa-solid fa-xmark" />
                    </button>
                </header>

                <div className="article-ai-messages" aria-busy={isGenerating}>
                    {messages.length === 0 && (
                        <div className="article-ai-welcome">
                            <div className="article-ai-welcome-icon">
                                {/* <AskAiButton /> */}
                            </div>

                            <h3>What would you like to explore?</h3>
                            <p>
                                Choose an option to get started, or ask
                                your own question about this article.
                            </p>

                            <div className="article-ai-options">
                                {QUICK_OPTIONS.map((option) => (
                                    <button
                                        type="button"
                                        className="article-ai-option"
                                        key={option.key}
                                        onClick={() => handleQuickOption(option)}
                                        disabled={isGenerating}
                                    >
                                        <span className="article-ai-option-icon">
                                            <i className={`fa-solid ${option.icon}`} />
                                        </span>

                                        <span className="article-ai-option-label">
                                            {option.label}
                                        </span>

                                        <i className="fa-solid fa-arrow-up-right-from-square article-ai-option-arrow" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {messages.map((message, index) => (
                        <div
                            className={`article-ai-message article-ai-message-${message.role}`}
                            key={`${index}-${message.role}`}
                        >
                            {message.role === "user" ? (
                                <>
                                    <div className="article-ai-bubble article-ai-user-bubble">
                                        {message.content}
                                    </div>

                                    <UserAvatar
                                        userData={userData}
                                        id={userId}
                                    />
                                </>
                            ) : (
                                <>
                                    <div className="article-ai-message-avatar">
                                        <AskAiButton />
                                    </div>

                                    <div className="article-ai-bubble article-ai-assistant-bubble">
                                        {message.content ? (
                                            <ReactMarkdown>
                                                {message.content}
                                            </ReactMarkdown>
                                        ) : (
                                            !message.complete && isGenerating && (
                                                <AssistantTypingIndicator />
                                            )
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    ))}

                    {/* {isGenerating && (
                        <div className="article-ai-searching">
                            <div className="article-ai-searching-avatar">
                                <AskAiButton />
                            </div>

                            <div className="article-ai-searching-content">
                                <span className="article-ai-searching-title">
                                    Searching this article
                                </span>

                                <span className="article-ai-dots" aria-label="Loading">
                                    <span />
                                    <span />
                                    <span />
                                </span>
                            </div>
                        </div>
                    )} */}

                    <div ref={messagesEndRef} />
                </div>

                {error && (
                    <div className="article-ai-error" role="alert">
                        <i className="fa-solid fa-circle-exclamation" />
                        <span>{typeof error === "string" ? error : error?.message || "Something went wrong."}</span>

                        <button
                            type={isGenerating ? "button" : "submit"}
                            onClick={isGenerating ? handleStop : undefined}
                            disabled={!isGenerating && !input.trim()}
                            aria-label={isGenerating ? "Stop generation" : "Send message"}
                        >
                            <i className={`fa-solid ${isGenerating ? "fa-stop" : "fa-arrow-up"}`} />
                        </button>
                    </div>
                )}

                <form className="article-ai-composer" onSubmit={handleSubmit}>
                    <UserAvatar userData={userData} id={userId} />

                    <div className="article-ai-composer-box">
                        <textarea
                            value={input}

                            onChange={(event) => {
                                const value = event.target.value.slice(0, 300);
                                setInput(value);

                                event.target.style.height = "auto";
                                event.target.style.height =
                                    `${Math.min(event.target.scrollHeight, 120)}px`;
                            }}

                            onKeyDown={(event) => {
                                if (
                                    event.key === "Enter" &&
                                    !event.shiftKey
                                ) {
                                    event.preventDefault();
                                    handleSubmit(event);
                                }
                            }}
                            placeholder="Ask about this article..."
                            maxLength={300}
                            rows={1}
                            aria-label="Ask about this article"
                            disabled={isGenerating}
                        />

                        <div className="article-ai-composer-footer">
                            <span>{input.length}/300</span>

                            <button
                                type="submit"
                                disabled={isGenerating || !input.trim()}
                                aria-label="Send message"
                            >
                                <i className="fa-solid fa-arrow-up" />
                            </button>
                        </div>
                    </div>
                </form>

                <footer className="article-ai-footer">
                    <i className="fa-solid fa-sparkles" />
                    Answers focused on your current article
                </footer>
            </section>
        </div>
    );
}
