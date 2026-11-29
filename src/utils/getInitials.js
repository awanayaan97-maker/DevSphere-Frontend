

export function getInitials(userData) {
    const firstInitial = userData?.firstName?.trim().charAt(0) || "";
    const lastInitial = userData?.lastName?.trim().charAt(0) || "";
    const initials = `${firstInitial}${lastInitial}`.toUpperCase();
    return initials || "U";
}