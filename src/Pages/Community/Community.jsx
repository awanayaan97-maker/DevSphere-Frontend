

import { useContext, useState } from "react";
import CommunityPostCard from "../../Components/CommunityPostCard/CommunityPostCard";
import "./Community.css";
import CommunityComposer from "../../Components/CommunityComposer/CommunityComposer";
import { AuthContext } from "../../Context/AuthContext";
import SortDropdown from "../../Components/SortDropdown/SortDropdown";
import usePaginationQuery from "../../hooks/usePaginationQuery";
import SectionLoader from "../../Components/SectionLoader/SectionLoader";
import ResponsePopup from "../../Components/ResponsePopup/ResponsePopup";
import useCallApi from "../../hooks/useCallApi";
import ArticlesEndMessage from "../../Components/ArticlesEndMessage/ArticlesEndMessage";
import NoResults from "../../Components/NoResults/NoResults";
import DevelopersToFollow from "../../Components/DevelopersToFollow/DevelopersToFollow";
import CommunityAI from "../../Components/CommunityAI/CommunityAI";
import Alert from "../../Components/Alert/Alert";
import useCheckLogin from "../../hooks/useCheckLogin";
import useDiscoverData from "../../hooks/useDiscoverData";
import useUrlFilters from "../../hooks/useUrlFilters";
import { useQueryClient } from "@tanstack/react-query";

function Community() {

    const API_URL = import.meta.env.VITE_API_URL;
    const token = localStorage.getItem("token");
    const queryClient = useQueryClient();
    const { user } = useContext(AuthContext);
    const [showComposer, setShowComposer] = useState(false);
    const [postToEdit, setPostToEdit] = useState(null);
    const [isAIopen, setIsAIopen] = useState(false);
    const [confirmDeletePost, setConfirmDeletePost] = useState(null)
    const { callApi } = useCallApi();
    const { trendingTopics, popularUsers, tagsLoading, devsLoading } = useDiscoverData("posts")
    const { showAlert, setShowAlert, check } = useCheckLogin();
    const { getParam, updateFilter, buildUrl } = useUrlFilters({
        sort: "latest",
        feed: "All Posts"
    })

    const sort = getParam("sort", "latest");
    const feed = getParam("feed", "All Posts");
    const topic = getParam("topic");
    const url = buildUrl(`${API_URL}/api/post`);

    const { fetchData, loading, error, setError, hasMore, queryKey } = usePaginationQuery(url, "GET", [], token, 'posts')

    function handleEditPost(postId) {
        const selectedPost = fetchData.find((post) => post._id === postId);
        if (!selectedPost) {
            console.error("Post not found");
            return;
        }
        setPostToEdit(selectedPost);
        setShowComposer(true);
    }

    async function handleDeletePost(postId) {
        if (!postId || !queryKey || !Array.isArray(queryKey) || queryKey.length === 0) {
            return;
        }

        const targetPostId = postId;
        setConfirmDeletePost(null);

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
                        ? page.filter((post) => post._id !== targetPostId)
                        : page
                ),
            };
        });

        try {
            const apiUrl = `${API_URL}/api/post/${targetPostId}`;
            const result = await callApi(apiUrl, "DELETE", null, token);

            if (!result?.status) {
                throw new Error("Delete failed");
            }

            await queryClient.invalidateQueries({ queryKey });
        } catch (error) {
            console.error("Failed to delete post, rolling back:", error);

            if (Array.isArray(previousQueries)) {
                previousQueries.forEach(([exactKey, data]) => {
                    queryClient.setQueryData(exactKey, data);
                });
            }
        }
    }

    const handleSort = (e) => updateFilter("sort", e.target.value.trim());
    const handleFeed = (value) => updateFilter("feed", value, "topic");
    const handleTopic = (value) => updateFilter("topic", value, "feed");
    const showEmpty = !loading && !error && fetchData.length === 0;

    if (tagsLoading || devsLoading) return <SectionLoader />
    if (error) return <ResponsePopup message={error} closePopup={() => setError(null)} />

    if (showAlert || confirmDeletePost !== null) return <Alert
        title={showAlert ? `Login Required` : 'Delete Post'}
        message={showAlert ? 'Please log in or create an account to continue' : 'Are you sure you want to delete post?'}
        actionText={showAlert ? 'Login Now' : 'Delete Post'}
        onAction={showAlert ? () => navigate("/login") : () => handleDeletePost(confirmDeletePost)}
        onClose={() => {
            setShowAlert(false)
            setConfirmDeletePost(null)
        }}
    />

    return (
        <main className="community-page">
            <header className="community-header">
                <div className="community-heading">
                    <h1>Community Hub</h1>
                    <p>
                        Engage with developer posts, explore trending topics, and collaborate with AI.
                    </p>
                </div>

                <button className="ai-assistant-btn" onClick={() => check(setIsAIopen)}>
                    <span>AI Assistant</span>
                </button>
            </header>

            <section
                className="community-create-card"
                onClick={() => check(setShowComposer)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setShowComposer(true);
                    }
                }}
            >
                <div className="community-create-top">
                    <div className="community-create-avatar">
                        {user?.profileImage ? (
                            <img
                                src={user?.profileImage}
                                alt={`${user?.firstName || ""} ${user?.lastName || ""}`}
                                className="community-avatar-img"
                            />
                        ) : (
                            <span className="community-avatar-initials">
                                {user?.firstName?.[0] || ""}
                                {user?.lastName?.[0] || ""}
                            </span>
                        )}
                    </div>

                    <div className="community-create-placeholder">
                        <h3>Write a post...</h3>
                        <p>
                            Ask a question, share code, or showcase your latest project.
                        </p>
                    </div>
                </div>

                <div className="community-create-actions">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            check(setShowComposer)
                        }}
                    >
                        <i className="fa-solid fa-code" />
                        Code
                    </button>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            check(setShowComposer)
                        }}
                    >
                        <i className="fa-regular fa-image" />
                        Media
                    </button>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            check(setShowComposer)
                        }}
                    >
                        <i className="fa-regular fa-circle-question" />
                        Discussion
                    </button>
                </div>
            </section>

            {showComposer && (
                <div className="community-composer-overlay">
                    <div className="community-composer-modal">
                        <CommunityComposer
                            onClose={() => {
                                setShowComposer(false);
                                setPostToEdit(null);
                            }}
                            postToEdit={postToEdit}
                            queryKey={queryKey}
                        />
                    </div>
                </div>
            )}

            <div className="community-mobile-recommendations">

                <section className="community-sidebar-card">
                    <h3>Trending Topics</h3>

                    <div className="community-trending-list">
                        <div className="community-trending-track">
                            {trendingTopics?.map((item) => {
                                return (
                                    <div className="community-trending-item">
                                        <span onClick={() => handleTopic(item.tagValue)}>#{item.tagValue}</span>
                                        <small>{item.count}posts</small>
                                    </div>
                                )

                            })}

                        </div>
                    </div>
                </section>
                <DevelopersToFollow developers={popularUsers} variant="cards" />
            </div>

            {/* Feed tabs: UI only */}
            <nav className="community-feed-tabs">
                <button
                    type="button"
                    className={`community-tab ${feed === "All Posts" ? "active" : ""}`}
                    onClick={() => handleFeed("All Posts")}
                >
                    All Posts
                </button>

                <button
                    type="button"
                    className={`community-tab ${feed === "Discussion" ? "active" : ""}`}
                    onClick={() => handleFeed("Discussion")}
                >
                    Discussions
                </button>

                <button
                    type="button"
                    className={`community-tab ${feed === "Projects" ? "active" : ""}`}
                    onClick={() => handleFeed("Projects")}
                >
                    Projects
                </button>

                <button
                    type="button"
                    className={`community-tab ${feed === "Learning" ? "active" : ""}`}
                    onClick={() => handleFeed("Learning")}
                >
                    Learning
                </button>

            </nav>

            {/* Feed layout */}
            <div className="community-layout">

                {/* Desktop sidebar — right side */}
                <aside className="community-sidebar community-sidebar-desktop">

                    <section className="community-sidebar-card">
                        <h3>Trending Topics</h3>

                        <div className="community-trending-list">

                            {trendingTopics?.map((item) => {
                                return (
                                    <div className="community-trending-item">
                                        <span onClick={() => handleTopic(item.tagValue)}>#{item.tagValue}</span>
                                        <small>{item.count} posts</small>
                                    </div>
                                )

                            })}

                        </div>
                    </section>

                    <DevelopersToFollow developers={popularUsers} variant="list" />

                </aside>


                {/* Community feed */}
                <section className="community-feed">

                    <div className="community-feed-heading">
                        <h2>Community Feed</h2>
                        <SortDropdown sort={sort} handleSort={handleSort} />
                    </div>

                    {loading && fetchData.length === 0 ? (
                        <div className="loader" style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
                            <SectionLoader />
                        </div>
                    ) : fetchData.length > 0 ? (
                        <>
                            {fetchData.map((post) => (
                                <CommunityPostCard
                                    key={post._id}
                                    post={post}
                                    onEdit={handleEditPost}
                                    onDelete={setConfirmDeletePost}
                                    queryKey={queryKey}
                                />
                            ))}

                            {loading && (
                                <div className="loader" style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
                                    <SectionLoader />
                                </div>
                            )}
                        </>
                    ) : (

                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '60px 20px', textAlign: 'center' }}>
                            <NoResults
                                title="No posts found"
                                message={
                                    feed
                                        ? `There are no posts available in the ${feed.toLowerCase()} feed right now. Be the first one to share an update!`
                                        : "No posts have been shared in this feed yet. Start the conversation by creating a new post!"
                                }
                            />
                        </div>
                    )}

                    {!hasMore && !loading && fetchData.length > 0 && (
                        <ArticlesEndMessage message={"You've seen all the latest posts. Check back later for more community updates!"} />
                    )}

                </section>

            </div>

            {isAIopen && (
                <div className="community-ai-overlay">
                    <CommunityAI onClose={() => setIsAIopen(false)} />
                </div>
            )}

        </main>
    );
}

export default Community;