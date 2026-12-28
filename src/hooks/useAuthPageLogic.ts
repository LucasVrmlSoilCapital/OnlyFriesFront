import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";

export type AuthFailure = "signInFailed";

export const useAuthPageLogic = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [failure, setFailure] = useState<AuthFailure | null>(null);

  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const pathAfterLogin: string = location.state?.pathAfterLogin ?? "/";

  // Rediriger si l'utilisateur est déjà connecté
  useEffect(() => {
    if (user) {
      navigate(pathAfterLogin, { replace: true });
    }
  }, [user, navigate, pathAfterLogin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Veuillez remplir tous les champs");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    setFailure(null);

    if (isSignUp) {
      const { error: signUpError } = await signUp(email, password);
      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      const { error: signInError } = await signIn(email, password);
      setLoading(false);

      if (signInError) {
        setMessage(
          "Inscription réussie ! Vérifiez votre email pour confirmer votre compte."
        );
      } else {
        navigate(pathAfterLogin);
      }
    } else {
      const { error } = await signIn(email, password);
      setLoading(false);

      if (error) {
        setFailure("signInFailed");
      } else {
        navigate(pathAfterLogin);
      }
    }
  };

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setError("");
    setMessage("");
    setFailure(null);
  };

  return {
    // State
    isSignUp,
    email,
    setEmail,
    password,
    setPassword,
    loading,
    message,
    error,
    failure,

    // Actions
    handleSubmit,
    toggleMode,
  };
};
