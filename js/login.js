const loginSection = document.getElementById("login-section");
const appSection = document.getElementById("app-section");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const appStatus = document.getElementById("app-status");
const userInfo = document.getElementById("user-info");
const dataResults = document.getElementById("data-results");
const loginButton = document.getElementById("login-button");
const passwordInput = document.getElementById("password");
const retryButton = document.getElementById("retry-button");
const logoutButton = document.getElementById("logout-button");

let supabase;
let validationId = 0;
let dataRequestId = 0;
let redirectNotice = null;
let returnDestination = null;
let activeAccessToken = null;
let activeUser = null;
let activeGroupId = null;

function errorMessage(error) {
  if (error && typeof error.message === "string") return error.message;
  if (typeof error === "string") return error;
  return error == null ? "Erro desconhecido." : String(error);
}

function authenticationErrorMessage(error) {
  const code = typeof error?.code === "string" ? error.code.toLowerCase() : "";
  const message = typeof error?.message === "string" ? error.message.toLowerCase() : "";
  if (code === "invalid_credentials" || message === "invalid login credentials") {
    return "Usuário inexistente ou senha incorreta.";
  }
  return `Não foi possível autenticar: ${errorMessage(error)}`;
}

function safeReturnUrl(value) {
  if (!value) return null;
  try {
    const destination = new URL(value, window.location.origin);
    const loginPath = new URL("./login.html", window.location.href).pathname;
    return destination.origin === window.location.origin && destination.pathname !== loginPath
      ? destination.href
      : null;
  } catch {
    return null;
  }
}

function setStatus(element, message, state = "info") {
  element.textContent = message;
  element.dataset.state = state;
  element.hidden = !message;
}

function clearPrivateState(
  message = redirectNotice || "Entre com seu e-mail e senha para validar o acesso.",
  state = redirectNotice ? "error" : "info"
) {
  validationId += 1;
  dataRequestId += 1;
  activeAccessToken = null;
  activeUser = null;
  activeGroupId = null;
  window.PixelsArtStudioAccess = null;
  loginSection.hidden = false;
  appSection.hidden = true;
  userInfo.textContent = "";
  dataResults.textContent = "";
  retryButton.hidden = true;
  loginButton.disabled = false;
  setStatus(appStatus, "");
  setStatus(loginStatus, message, state);
}

async function signOutAfterMembershipFailure(message) {
  let signOutFailure = "";

  try {
    const { error } = await supabase.auth.signOut();
    if (error) signOutFailure = ` Não foi possível encerrar a sessão: ${error.message}`;
  } catch (error) {
    signOutFailure = ` Não foi possível encerrar a sessão: ${errorMessage(error)}`;
  }

  clearPrivateState(`${message}${signOutFailure} O acesso aos dados permanece bloqueado.`, "error");
}

async function loadGroupData(expectedValidationId) {
  if (!activeGroupId || !activeUser) {
    setStatus(appStatus, "O grupo autenticado não está disponível para consulta.", "error");
    return;
  }

  const requestId = ++dataRequestId;
  dataResults.textContent = "";
  retryButton.hidden = true;
  retryButton.disabled = true;
  setStatus(appStatus, "Grupo validado. Consultando os dados compartilhados...");

  try {
    const [materials, packaging, settings] = await Promise.all([
      supabase.from("materials").select("*").eq("group_id", activeGroupId),
      supabase.from("packaging").select("*").eq("group_id", activeGroupId),
      supabase.from("pricing_settings").select("*").eq("group_id", activeGroupId)
    ]);

    if (requestId !== dataRequestId || expectedValidationId !== validationId) return;

    const failedQuery = [
      ["materiais", materials],
      ["embalagens", packaging],
      ["configurações", settings]
    ].find(([, result]) => result.error);

    if (failedQuery) {
      const [tableName, result] = failedQuery;
      setStatus(
        appStatus,
        `Não foi possível consultar ${tableName}: ${result.error.message}. A sessão continua ativa; você pode tentar novamente.`,
        "error"
      );
      retryButton.hidden = false;
      return;
    }

    dataResults.textContent = JSON.stringify({
      materiais: materials.data,
      embalagens: packaging.data,
      configuracoes: settings.data
    }, null, 2);
    setStatus(appStatus, "Login, grupo e consultas validados. Esta página não altera os dados.", "success");
  } catch (error) {
    if (requestId !== dataRequestId || expectedValidationId !== validationId) return;
    setStatus(
      appStatus,
      `Falha ao consultar os dados: ${errorMessage(error)}. A sessão continua ativa; você pode tentar novamente.`,
      "error"
    );
    retryButton.hidden = false;
  } finally {
    if (requestId === dataRequestId) retryButton.disabled = false;
  }
}

async function validateSession(session) {
  if (!session) {
    clearPrivateState();
    return;
  }

  if (session.access_token === activeAccessToken) return;

  activeAccessToken = session.access_token;
  activeUser = session.user;
  activeGroupId = null;
  loginButton.disabled = true;
  const currentValidationId = ++validationId;

  loginSection.hidden = false;
  appSection.hidden = true;
  dataResults.textContent = "";
  setStatus(loginStatus, "Login realizado. Verificando a associação ao grupo...");

  let membershipResult;
  try {
    membershipResult = await supabase
      .from("group_members")
      .select("group_id, role")
      .eq("user_id", session.user.id);
  } catch (error) {
    if (currentValidationId !== validationId) return;
    await signOutAfterMembershipFailure(
      `Não foi possível verificar a associação ao grupo: ${errorMessage(error)}.`
    );
    return;
  }

  if (currentValidationId !== validationId) return;

  if (membershipResult.error) {
    await signOutAfterMembershipFailure(
      `Não foi possível verificar a associação ao grupo: ${membershipResult.error.message}.`
    );
    return;
  }

  const memberships = membershipResult.data;
  if (!memberships || memberships.length !== 1 || typeof memberships[0].group_id !== "string" || !memberships[0].group_id) {
    const reason = memberships?.length
      ? "O usuário possui mais de uma associação a grupos."
      : "O usuário não possui um grupo configurado.";
    await signOutAfterMembershipFailure(reason);
    return;
  }

  activeGroupId = memberships[0].group_id;
  window.PixelsArtStudioAccess = {
    groupId: activeGroupId,
    role: memberships[0].role
  };
  userInfo.textContent = `Usuário: ${session.user.email || session.user.id} | Grupo: ${activeGroupId}`;
  loginSection.hidden = true;
  appSection.hidden = false;
  await loadGroupData(currentValidationId);
  if (activeGroupId && returnDestination) window.location.replace(returnDestination);
}

async function initialize() {
  try {
    ({ supabase } = await import("./supabase.js"));
  } catch (error) {
    setStatus(loginStatus, `Não foi possível iniciar o acesso: ${errorMessage(error)}`, "error");
    loginButton.disabled = true;
    loginForm.addEventListener("submit", event => event.preventDefault());
    return;
  }

  const query = new URLSearchParams(window.location.search);
  redirectNotice = query.get("message");
  returnDestination = safeReturnUrl(query.get("next"));
  if (redirectNotice) setStatus(loginStatus, redirectNotice, "error");

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    loginButton.disabled = true;
    setStatus(loginStatus, "Validando acesso...");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        passwordInput.value = "";
        setStatus(loginStatus, authenticationErrorMessage(error), "error");
        passwordInput.focus();
        return;
      }
      loginForm.reset();
      await validateSession(data.session);
    } catch (error) {
      passwordInput.value = "";
      setStatus(loginStatus, authenticationErrorMessage(error), "error");
      passwordInput.focus();
    } finally {
      loginButton.disabled = false;
    }
  });

  retryButton.addEventListener("click", () => {
    void loadGroupData(validationId);
  });

  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    setStatus(appStatus, "Encerrando a sessão...");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setStatus(appStatus, `Não foi possível encerrar a sessão: ${error.message}`, "error");
        return;
      }
      clearPrivateState("Você saiu da sua conta.", "success");
    } catch (error) {
      setStatus(appStatus, `Não foi possível encerrar a sessão: ${errorMessage(error)}`, "error");
    } finally {
      logoutButton.disabled = false;
    }
  });

  async function synchronizeSession(event) {
    if (event === "SIGNED_OUT") {
      clearPrivateState("Sua sessão foi encerrada.");
      return;
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        clearPrivateState(`Não foi possível recuperar a sessão: ${error.message}`, "error");
        return;
      }
      await validateSession(data.session);
    } catch (error) {
      clearPrivateState(`Não foi possível recuperar a sessão: ${errorMessage(error)}`, "error");
    }
  }

  supabase.auth.onAuthStateChange(event => {
    window.setTimeout(() => {
      void synchronizeSession(event);
    }, 0);
  });

  void synchronizeSession("INITIAL_SESSION");
}

void initialize();
