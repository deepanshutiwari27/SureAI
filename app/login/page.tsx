import { AuthForm } from "@/components/auth/auth-form";
import { isDemoLoginEnabled, isLocalPreviewEnabled, isSupabaseConfigured } from "@/lib/config";

export default function LoginPage() {
  const supabaseReady = isSupabaseConfigured();
  const localPreviewEnabled = isLocalPreviewEnabled();
  const demoLoginEnabled = isDemoLoginEnabled();

  return (
    <AuthForm
      mode="login"
      supabaseReady={supabaseReady}
      localPreviewEnabled={localPreviewEnabled}
      demoLoginEnabled={demoLoginEnabled}
    />
  );
}
