import { RunHistoryList } from "@/components/app/run-history-list";
import { getRunHistory, requireAppUser } from "@/lib/app-data";
import { isSupabaseConfigured } from "@/lib/config";
import { isLocalPreviewEnabled } from "@/lib/config";

export default async function HistoryPage() {
  const user = await requireAppUser();
  const runs = await getRunHistory(user.id);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold">Chat history</h1>
        <p className="mt-2 text-muted dark:text-zinc-500">
          Full prompts, optional context, and assistant replies for each run. Only you can see your history.
        </p>
        {!isSupabaseConfigured() && isLocalPreviewEnabled() ? (
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
            Development preview does not persist history. Configure Supabase to save conversations.
          </p>
        ) : null}
      </div>

      <RunHistoryList runs={runs} />
    </div>
  );
}
