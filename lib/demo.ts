export const demoLogin = {
  email: "demo@sureai.local",
  password: "SureAI-Demo-2026!"
};

export const DEMO_SESSION_COOKIE = "sureai-demo-session";
export const DEMO_USER_ID = "demo-preview";

export function isValidDemoCredentials(email: string, password: string) {
  return email.trim().toLowerCase() === demoLogin.email.toLowerCase() && password === demoLogin.password;
}
