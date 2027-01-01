import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { accountAccessoryIdsOf } from "../utils/wornAccessories";

export const useAppTopBarLogic = () => {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const pathParts = location.pathname.split("/");
  const sessionCode = pathParts[1] === "session" ? pathParts[2] : undefined;

  const goToStartPage = () => {
    navigate("/");
  };

  const copySessionLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/session/${sessionCode}`);
  };

  const signOutAndGoToStartPage = async () => {
    await signOut();
    goToStartPage();
  };

  const openProfile = () => setIsProfileOpen(true);

  const closeProfile = () => setIsProfileOpen(false);

  const session = sessionCode ? { code: sessionCode, onCopy: copySessionLink } : undefined;
  // Supabase types the email as optional, for phone sign-ins: the app signs in by email.
  const person = user?.email
    ? {
        fullName: user.user_metadata?.full_name,
        email: user.email,
        accessoryIds: accountAccessoryIdsOf(user.user_metadata?.picture_accessories),
        onOpenProfile: openProfile,
        onSignOut: signOutAndGoToStartPage,
      }
    : undefined;

  return { session, person, isProfileOpen, closeProfile, goToStartPage };
};
