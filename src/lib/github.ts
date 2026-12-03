import { SEASON } from "./season";

export class GitHubError extends Error {
  constructor(
    public kind: "not-found" | "rate-limited" | "unauthorized" | "upstream",
    message: string,
  ) {
    super(message);
  }
}

type Lang = { name: string; color: string | null };

export type RawRepo = {
  contributions: { totalCount: number };
  repository: {
    name: string;
    owner: { login: string };
    isPrivate: boolean;
    stargazerCount: number;
    description: string | null;
    primaryLanguage: Lang | null;
    languages: { edges: { size: number; node: Lang }[] };
  };
};

export type RawProfile = {
  id: string;
  login: string;
  name: string | null;
  avatarUrl: string;
  contributionsCollection: {
    totalCommitContributions: number;
    restrictedContributionsCount: number;
    totalPullRequestContributions: number;
    totalPullRequestReviewContributions: number;
    totalIssueContributions: number;
    totalRepositoriesWithContributedCommits: number;
    contributionCalendar: {
      totalContributions: number;
      weeks: { contributionDays: { date: string; contributionCount: number; weekday: number }[] }[];
    };
    commitContributionsByRepository: RawRepo[];
  };
};

export type RawCommit = {
  committedDate: string;
  message: string;
  additions: number;
  deletions: number;
};

const PROFILE_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    id login name avatarUrl
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions restrictedContributionsCount
      totalPullRequestContributions totalPullRequestReviewContributions
      totalIssueContributions totalRepositoriesWithContributedCommits
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday } }
      }
      commitContributionsByRepository(maxRepositories: 10) {
        contributions { totalCount }
        repository {
          name owner { login } isPrivate stargazerCount description
          primaryLanguage { name color }
          languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name color } }
          }
        }
      }
    }
  }
}`;

function pickPoolToken() {
  const pool = (process.env.GITHUB_TOKENS ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (pool.length === 0) throw new GitHubError("unauthorized", "No GitHub token configured");
  return pool[Math.floor(Math.random() * pool.length)];
}

async function graphql<T>(query: string, variables: Record<string, unknown>, token: string): Promise<T> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      authorization: `bearer ${token}`,
      "content-type": "application/json",
      "user-agent": "commitfm",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (res.status === 401) throw new GitHubError("unauthorized", "GitHub rejected the token");
  if (res.status === 403 || res.status === 429) throw new GitHubError("rate-limited", "GitHub rate limit reached");
  if (!res.ok) throw new GitHubError("upstream", `GitHub responded ${res.status}`);
  const body = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] };
  if (body.errors?.some((e) => e.type === "NOT_FOUND")) throw new GitHubError("not-found", "No such GitHub user");
  if (body.errors?.some((e) => e.type === "RATE_LIMITED")) throw new GitHubError("rate-limited", "GitHub rate limit reached");
  if (!body.data) throw new GitHubError("upstream", body.errors?.[0]?.message ?? "Empty GitHub response");
  return body.data;
}

export async function fetchGitHubYear(login: string, ownerToken?: string) {
  const token = ownerToken ?? pickPoolToken();
  const from = `${SEASON}-01-01T00:00:00Z`;
  const to = `${SEASON}-12-31T23:59:59Z`;

  const { user } = await graphql<{ user: RawProfile | null }>(PROFILE_QUERY, { login, from, to }, token);
  if (!user) throw new GitHubError("not-found", "No such GitHub user");

  const repos = user.contributionsCollection.commitContributionsByRepository
    .filter((r) => !r.repository.isPrivate || ownerToken)
    .slice(0, 5);

  let commits: RawCommit[] = [];
  if (repos.length > 0) {
    const fields = repos
      .map(
        (r, i) => `r${i}: repository(owner: ${JSON.stringify(r.repository.owner.login)}, name: ${JSON.stringify(r.repository.name)}) {
          defaultBranchRef { target { ... on Commit {
            history(first: 100, author: { id: $id }, since: $from, until: $to) {
              nodes { committedDate message additions deletions }
            }
          } } }
        }`,
      )
      .join("\n");
    const historyQuery = `query($id: ID!, $from: GitTimestamp!, $to: GitTimestamp!) { ${fields} }`;
    type History = { defaultBranchRef: { target: { history?: { nodes: RawCommit[] } } } | null } | null;
    try {
      const data = await graphql<Record<string, History>>(historyQuery, { id: user.id, from, to }, token);
      commits = Object.values(data).flatMap((r) => r?.defaultBranchRef?.target?.history?.nodes ?? []);
    } catch (err) {
      if (err instanceof GitHubError && err.kind === "rate-limited") throw err;
    }
  }

  return { user, commits, source: ownerToken ? ("owner" as const) : ("public" as const) };
}
