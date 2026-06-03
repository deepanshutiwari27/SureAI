import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/app-data";

export async function GET() {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const owner = process.env.GENERIC_AGENT_REPO_OWNER;
  const repo = process.env.GENERIC_AGENT_REPO_NAME;
  const token = process.env.GITHUB_TOKEN;
  const branch = process.env.GENERIC_AGENT_DEFAULT_BRANCH || "main";

  if (!owner || !repo || !token) {
    return NextResponse.json({
      configured: false,
      message: "Add GITHUB_TOKEN, GENERIC_AGENT_REPO_OWNER, and GENERIC_AGENT_REPO_NAME to enable the shared repo connection."
    });
  }

  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/branches/${branch}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    },
    next: {
      revalidate: 60
    }
  });

  if (!response.ok) {
    return NextResponse.json({
      configured: true,
      connected: false,
      status: response.status
    });
  }

  const data = await response.json();

  return NextResponse.json({
    configured: true,
    connected: true,
    owner,
    repo,
    branch,
    commit: data.commit?.sha
  });
}
