

import "./PostCard.css";
import { shortTimeAgo } from "../../utils/dateHelpers";
import { useNavigate } from "react-router-dom";
import Alert from "../../Components/Alert/Alert";
import useCallApi from "../../hooks/useCallApi";
import { AuthContext } from "../../Context/AuthContext";
import { useState, useEffect, useRef, useContext } from "react"
import CommentSection from "../CommentSection/CommentSection";
import { useBookmarkToggle } from "../../hooks/useBookmarkToggle";
import useCheckLogin from "../../hooks/useCheckLogin";
import useComments from "../../hooks/useComments";
import { useQueryClient } from "@tanstack/react-query"
import { useLikeToggle } from "../../hooks/useLikeToggle";

function PostCard({ post, isBookmarkPage, url, queryKey }) {

    const { user, socket } = useContext(AuthContext);
    const queryClient = useQueryClient();
    const API_URL = import.meta.env.VITE_API_URL;
    const token = localStorage.getItem("token");
    const navigate = useNavigate();
    const { showAlert, setShowAlert, check } = useCheckLogin();
    const [menuOpen, setMenuOpen] = useState(false);
    const [confirmDeleteArticle, setConfirmDeleteArticle] = useState(null)
    const { callApi } = useCallApi();
    const { showLikeAlert, setShowLikeAlert, toggleLikeMutation } = useLikeToggle();
    const { bookmarkAlert, setBookmarkAlert, toggleBookmarkMutation } = useBookmarkToggle();

    const menuRef = useRef(null);
    const plainText = stripHTML(post.content);
    const preview = handlePostDescription(plainText, 200);
    const isOwnArticle = !isBookmarkPage && (post?.authorDetails?._id === user?._id);

    const {
        commentsOpen,
        setCommentsOpen,
        comments,
        commentsQueryKey,
        commentText,
        setCommentText,
        setEditingCommentId,
        handleAddComment,
        toggleComments,
        handleDeleteComment,
        commentsLoading
    } = useComments(post?._id, "article")


    function stripHTML(html) {
        const doc = new DOMParser().parseFromString(html, "text/html");
        return doc.body.textContent || "";
    }

    function handlePostDescription(text, maxLength = 200) {

        if (text.length <= maxLength) return text;

        const trimText = text?.slice(0, maxLength);
        const checkText = trimText.lastIndexOf('.') !== -1 ? trimText.lastIndexOf('.') : trimText.lastIndexOf('!') ? trimText.lastIndexOf('!') : -1

        if (checkText === -1) {
            return `${trimText}...`
        }

        return trimText.slice(0, checkText + 1)

    }

    const handleDeleteArticle = (id) => {
        if (!id) return;

        const targetArticleId = id;
        setMenuOpen(false);
        setConfirmDeleteArticle(null);

        const deleteDraft = async () => {
            if (!queryKey || !Array.isArray(queryKey) || queryKey.length === 0) {
                return;
            }

            await queryClient.cancelQueries({ queryKey });
            const previousQueries = queryClient.getQueriesData({ queryKey });

            queryClient.setQueriesData({ queryKey }, (oldData) => {
                if (!oldData || !Array.isArray(oldData.pages)) {
                    return oldData;
                }

                return {
                    ...oldData,
                    pages: oldData.pages.map((page) =>
                        Array.isArray(page)
                            ? page.filter((article) => article._id !== targetArticleId)
                            : page
                    ),
                };
            });

            try {
                const result = await callApi(
                    `${API_URL}/api/article/${targetArticleId}`,
                    "DELETE",
                    [],
                    token
                );

                if (!result?.status) {
                    throw new Error("Delete failed");
                }

                await queryClient.invalidateQueries({ queryKey });
            } catch (error) {
                console.error("Failed to delete article, rolling back:", error);

                if (Array.isArray(previousQueries)) {
                    previousQueries.forEach(([exactKey, data]) => {
                        queryClient.setQueryData(exactKey, data);
                    });
                }
            }
        };

        deleteDraft();
    };

    const handleLikeClick = () => {

        console.log(post._id, "Post ki id");
        console.log(queryKey, "query key");
        toggleLikeMutation.mutate({
            url: `${API_URL}/api/article/like/${post._id}`,
            itemId: post._id,
            queryKey: ['articles', 'feed', user._id]
        });
    };

    const handleBookmarkClick = () => {
        toggleBookmarkMutation.mutate({
            url: `${API_URL}/api/article/bookmark/${post._id}`,
            itemId: post?._id,
            queryKey: ['articles', 'feed', user._id],
        })
    }

    useEffect(() => {

        if (!socket) return;
        socket.on("new_comment", (commentData) => {
            console.log("Live comment received via Socket:", commentData);

            queryClient.setQueryData(commentsQueryKey, (oldComments) => {
                if (!oldComments || !Array.isArray(oldComments)) {
                    return [commentData];
                }

                const exists = oldComments.some((c) => c._id === commentData._id);
                if (exists) return oldComments;
                return [...oldComments, commentData];
            });
        });

        return () => {
            socket.off("new_comment");
        };

    }, [socket, commentsQueryKey]);


    useEffect(() => {
        function handleClickOutside(e) {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    if (showAlert || showLikeAlert || bookmarkAlert || confirmDeleteArticle !== null) return <Alert
        title={confirmDeleteArticle ? 'Delete Article?' : 'Login Required'}
        message={confirmDeleteArticle ? 'Are you sure you want to delete article' : 'Please log in or create an account to continue'}
        actionText={confirmDeleteArticle ? 'Delete Article' : 'Login Now'}
        onAction={confirmDeleteArticle ? () => handleDeleteArticle(confirmDeleteArticle) : () => navigate("/login")}
        onClose={() => {
            setShowAlert(false)
            setShowLikeAlert(false)
            setBookmarkAlert(false)
            setConfirmDeleteArticle(null)
        }}
    />

    return (
        <article className="post-card">

            {isOwnArticle ? (
                <div className="post-card-menu" ref={menuRef}>

                    <button
                        type="button"
                        className="post-menu-trigger"
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        <i className="fa-solid fa-ellipsis-vertical"></i>
                    </button>

                    {menuOpen ? (
                        <div className="post-menu-dropdown">

                            <button
                                type="button"
                                onClick={() => navigate(`/article-editor/${post._id}`)}
                            >
                                <i className="fa-regular fa-pen-to-square"></i>
                                Edit Article
                            </button>

                            <button
                                type="button"
                                className="delete-option"
                                onClick={() => setConfirmDeleteArticle(post._id)}
                            >
                                <i className="fa-regular fa-trash-can"></i>
                                Delete Article
                            </button>

                        </div>
                    ) : null}

                </div>
            ) : null}


            {/* Author Header Section */}
            <div className="post-header">
                <div className="post-author">
                    <div className="author-avatar" onClick={() => navigate(`/user/${post.authorDetails?._id}`)}>
                        {post?.authorDetails?.profileImage ? (
                            <img
                                src={post?.authorDetails?.profileImage}
                                alt={post?.authorDetails?.firstName}
                            />
                        ) : (
                            <p>
                                {`${post.authorDetails?.firstName?.charAt(0) || ''}${post.authorDetails?.lastName?.charAt(0) || ''}`}
                            </p>
                        )}
                    </div>

                    <div className="author-info">
                        <div className="author-name-row">
                            <h3>
                                {post.authorDetails?.firstName} {post.authorDetails?.lastName}
                            </h3>
                            <span className="post-date">
                                • {shortTimeAgo(post.createdAt)}
                            </span>
                        </div>
                        <p className="author-role">
                            {post.authorDetails?.role || ""}
                        </p>
                    </div>
                </div>

            </div>

            {/* Article Content */}
            <div className="post-content">
                <div className="post-category">
                    {post.category}
                </div>

                <h2>
                    {post.title}
                </h2>

                <p className="post-description">
                    {post.description ? post.description : preview}
                </p>

                <div className="post-tags">
                    {post.tags?.map((tag) => (
                        <span key={tag?.tagId}>
                            #{tag?.tagValue}
                        </span>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="post-footer">
                <div className="post-stats">
                    <span onClick={handleLikeClick} className="like-btn">
                        {post?.isLiked ? (
                            <i className="fa-solid fa-heart" style={{ color: "#ef4444" }}></i>
                        ) : (
                            <i className="fa-regular fa-heart"></i>
                        )}

                        <span className="stat-count">
                            {post?.likesCount}
                        </span>
                    </span>

                    <span
                        className={`comment-btn ${commentsOpen ? "comment-btn-active" : ""}`}
                        onClick={toggleComments}
                    >
                        <i className="fa-regular fa-comment"></i>
                        <span className="stat-count">{comments?.length === 0 ? post.commentsCount : comments?.length}</span>
                    </span>

                    <span
                        onClick={handleBookmarkClick}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            cursor: "pointer",
                            background: "transparent",
                            border: "none",
                            padding: "0",
                            margin: "0",
                            boxShadow: "none"
                        }}
                    >
                        {post.isBookmark ? (
                            <i className="fa-solid fa-bookmark" style={{ color: "var(--color-accent)" }}></i>
                        ) : (
                            <i className="fa-regular fa-bookmark"></i>
                        )}
                        <span className="stat-count" style={{ lineHeight: "1" }}>
                            {post.bookmarksCount}
                        </span>
                    </span>

                </div>

                <button className="read-article-button" onClick={() => navigate(`/article/${post._id}`)}>
                    Read article
                    <i className="fa-solid fa-arrow-right"></i>
                </button>
            </div>


            {commentsOpen && (
                <CommentSection
                    comments={comments}
                    loading={commentsLoading}
                    onClose={() => setCommentsOpen(false)}
                    onAddComment={handleAddComment}
                    onDeleteComment={handleDeleteComment}
                    commentText={commentText}
                    setCommentText={setCommentText}
                    setEditingCommentId={setEditingCommentId}
                    onInput={check}
                    commentsQueryKey={commentsQueryKey}
                />
            )}

        </article>
    );
}

export default PostCard;