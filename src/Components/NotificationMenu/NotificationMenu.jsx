

import { useContext, useEffect, useRef, useState } from "react";

import { AuthContext } from "../../Context/AuthContext";
import NotificationDropdown from "../NotificationDropdown/NotificationDropdown";
import useCallApi from "../../hooks/useCallApi";

import "./NotificationMenu.css";

function NotificationMenu() {

    const token = localStorage.getItem("token");
    const API_URL = import.meta.env.VITE_API_URL;

    const {
        notifications,
        unreadCount,
        setUnreadCount
    } = useContext(AuthContext);

    const { callApi } = useCallApi();

    const [isNotificationOpen, setIsNotificationOpen] = useState(false);

    const notificationRef = useRef(null);

    useEffect(() => {

        if (!isNotificationOpen) return;

        const notificationTrue = async () => {
            try {
                await callApi(
                    `${API_URL}/api/user/notification`,
                    "PUT",
                    [],
                    token
                );
            } catch (error) {
                console.error("Failed to mark notifications as read:", error);
            }
        };

        notificationTrue();

    }, [isNotificationOpen]);

    useEffect(() => {

        const handleClickOutside = (event) => {

            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setIsNotificationOpen(false);
            }

        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };

    }, []);

    const handleNotificationToggle = () => {

        setIsNotificationOpen((prev) => {
            const nextState = !prev;

            if (nextState) {
                setUnreadCount(0);
            }

            return nextState;
        });

    };

    if (!token) return null;

    return (
        <div
            className="notification-menu-wrapper"
            ref={notificationRef}
        >

            <button
                type="button"
                className={`icon-btn notification-menu-button ${
                    isNotificationOpen
                        ? "notification-menu-button-active"
                        : ""
                }`}
                aria-label="Notifications"
                aria-expanded={isNotificationOpen}
                onClick={handleNotificationToggle}
            >

                <i className="fa-solid fa-bell"></i>

                {unreadCount > 0 && (
                    <span className="notification-menu-badge">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}

            </button>

            {isNotificationOpen && (
                <NotificationDropdown
                    notifications={notifications}
                />
            )}

        </div>
    );
}

export default NotificationMenu;
