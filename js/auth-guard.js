import { supabase } from "./supabase.js";

const loginUrl = new URL("../pages/login.html", import.meta.url);

function redirectToLogin(message) {
  const destination = new URL(loginUrl);
  const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (returnTo !== destination.pathname) destination.searchParams.set("next", returnTo);
  if (message) destination.searchParams.set("message", message);

  window.location.replace(destination.href);
}

export async function requireAuthenticatedSession() {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      redirectToLogin(`Não foi possível validar a sessão: ${error.message}`);
      return false;
    }
    if (!data.session) {
      redirectToLogin();
      return false;
    }
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    redirectToLogin(`Não foi possível validar a sessão: ${message}`);
    return false;
  }
}
