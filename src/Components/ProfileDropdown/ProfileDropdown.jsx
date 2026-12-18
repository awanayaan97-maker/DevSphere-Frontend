

import { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { AuthContext } from "../../Context/AuthContext";
import Alert from "../Alert/Alert";

import "./ProfileDropdown.css";

function ProfileDropdown() {

    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [showAlert, setShowAlert] = useState(false);

    const dropdownRef = useRef(null);

    useEffect(() => {

        const handleClickOutside = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };

    }, []);

    const handleLogoutConfirm = () => {
        logout();
        setIsDropdownOpen(false);
        setShowAlert(false);
        navigate("/login");
    };

    const renderAvatar = () => {

        if (user?.profileImage?.trim()) {
            return (
                <img
                    src={user.profileImage}
                    alt="Profile"
                    className="profile-dropdown-avatar-img"
                />
            );
        }

        return (
            <span className="profile-dropdown-avatar-initial">
                {user?.firstName?.charAt(0).toUpperCase() || "U"}
            </span>
        );
    };

    return (
        <>
            {showAlert && (
                <Alert
                    title="Log Out"
                    message="Are you sure you want to log out of your account?"
                    actionText="Log Out"
                    onAction={handleLogoutConfirm}
                    onClose={() => setShowAlert(false)}
                />
            )}

            <div
                className="profile-dropdown-wrapper"
                ref={dropdownRef}
            >

                <button
                    type="button"
                    className="profile-dropdown-trigger"
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    aria-label="User menu"
                    aria-expanded={isDropdownOpen}
                >
                    {renderAvatar()}
                </button>

                {isDropdownOpen && (
                    <div className="profile-dropdown-menu">

                        <div className="profile-dropdown-user-header">
                            <strong>
                                {user?.firstName} {user?.lastName || ""}
                            </strong>
                        </div>

                        <div className="profile-dropdown-divider"></div>

                        <ul className="profile-dropdown-links">

                            <li>
                                <Link
                                    to="/profile"
                                    onClick={() => setIsDropdownOpen(false)}
                                >
                                    <i className="fa-solid fa-user"></i>
                                    <span>Profile</span>
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/connections/followers"
                                    onClick={() => setIsDropdownOpen(false)}
                                >
                                    <i className="fa-solid fa-user-group"></i>
                                    <span>Connections</span>
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/drafts"
                                    onClick={() => setIsDropdownOpen(false)}
                                >
                                    <i className="fa-solid fa-file-lines"></i>
                                    <span>My Drafts</span>
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/bookmarks"
                                    onClick={() => setIsDropdownOpen(false)}
                                >
                                    <i className="fa-solid fa-bookmark"></i>
                                    <span>My Bookmarks</span>
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/settings"
                                    onClick={() => setIsDropdownOpen(false)}
                                >
                                    <i className="fa-solid fa-gear"></i>
                                    <span>Settings</span>
                                </Link>
                            </li>

                        </ul>

                        <div className="profile-dropdown-divider"></div>

                        <button
                            type="button"
                            className="profile-dropdown-logout"
                            onClick={() => {
                                setIsDropdownOpen(false);
                                setShowAlert(true);
                            }}
                        >
                            <i className="fa-solid fa-right-from-bracket"></i>
                            <span>Log Out</span>
                        </button>

                    </div>
                )}

            </div>
        </>
    );
}

export default ProfileDropdown;
