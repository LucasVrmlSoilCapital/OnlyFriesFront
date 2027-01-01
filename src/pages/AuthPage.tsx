import React from "react";
import type { ParseKeys } from "i18next";
import { useTranslation } from "react-i18next";
import { Banner, Button, Field, TextLink } from "../components/design";
import { BLOCK_CLASSES } from "../components/design/blockClasses";
import { SHAKE_CLASSES } from "../components/design/shakeClasses";
import { useAuthPageLogic } from "../hooks";
import type { AuthFailure } from "../hooks/useAuthPageLogic";

// The minimum length set in Supabase, read on the live project on 2026-12-28: change it here if the setting changes.
const MIN_PASSWORD_LENGTH = 6;

// The failures with no field of their own. The others show under their field.
const BANNERS_BY_FAILURE: Partial<Record<AuthFailure, { variant: "alert" | "neutral"; tagKey: ParseKeys; textKey: ParseKeys }>> = {
  signInFailed: { variant: "alert", tagKey: "common.errorTag", textKey: "signIn.failure.signInFailed" },
  signUpFailed: { variant: "alert", tagKey: "common.errorTag", textKey: "signIn.failure.signUpFailed" },
  emailToConfirm: { variant: "neutral", tagKey: "common.infoTag", textKey: "signIn.failure.emailToConfirm" },
};

const AuthPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    isSignUp,
    email,
    setEmail,
    password,
    setPassword,
    loading,
    failure,
    handleSubmit,
    toggleMode,
  } = useAuthPageLogic();
  const formKey = isSignUp ? "signIn.signUpForm" : "signIn.signInForm";
  const title = t(`${formKey}.title`);
  // The class leaves with the banner at the next try: the block shakes again at each failure.
  const shakeClasses = failure === "signInFailed" ? SHAKE_CLASSES : "";

  // The negative margin takes the yellow background behind the scalloped edge of the top bar.
  return (
    <div data-testid="auth-page" className="-mt-6 flex flex-1 items-center justify-center bg-page px-edge pb-section pt-6 text-left font-body text-body text-ink">
      <div className="w-full max-w-md pt-between">
        <section aria-label={title} className={`flex flex-col gap-between p-between ${BLOCK_CLASSES} ${shakeClasses}`}>
          <div className="space-y-tight text-center">
            <img src="/mascot/hungry.svg" alt="" data-testid="auth-mascot" className="mx-auto h-40" />
            <h1 className="font-display text-title">{title}</h1>
            <p>{t(`${formKey}.intro`)}</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-between">
            <Field
              label={t("signIn.email.label")}
              type="email"
              autoComplete="email"
              required
              placeholder={t("signIn.email.placeholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={failure === "emailAlreadyUsed" ? t("signIn.email.alreadyUsed") : undefined}
            />
            <Field
              label={t("signIn.password.label")}
              type="password"
              autoComplete="current-password"
              required
              placeholder={t("signIn.password.placeholder")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={
                failure === "passwordTooShort" ? t("signIn.password.tooShort", { count: MIN_PASSWORD_LENGTH }) : undefined
              }
            />
            <FailureBanner failure={failure} />
            <Button type="submit" busy={loading}>
              {loading ? t("signIn.submitting") : t(`${formKey}.submit`)}
            </Button>
          </form>

          <div className="text-center">
            <TextLink onClick={toggleMode}>
              {isSignUp ? t("signIn.signUpForm.switchToSignIn") : t("signIn.signInForm.switchToSignUp")}
            </TextLink>
          </div>
        </section>
      </div>
    </div>
  );
};

const FailureBanner: React.FC<{ failure: AuthFailure | null }> = ({ failure }) => {
  const { t } = useTranslation();
  const banner = failure && BANNERS_BY_FAILURE[failure];
  if (!banner) {
    return null;
  }

  return (
    <Banner variant={banner.variant} tag={t(banner.tagKey)}>
      {t(banner.textKey)}
    </Banner>
  );
};

export { AuthPage };
