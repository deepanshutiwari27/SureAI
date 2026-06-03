import { AuthForm } from "@/components/auth/auth-form";
import { isDemoLoginEnabled, isLocalPreviewEnabled, isSupabaseConfigured } from "@/lib/config";

export default function SignupPage() {
  return (
    <AuthForm
      mode="signup"
      supabaseReady={isSupabaseConfigured()}
      localPreviewEnabled={isLocalPreviewEnabled()}
      demoLoginEnabled={isDemoLoginEnabled()}
    />
  );
}
