import matter from "gray-matter"

// The slug comes from the visitor's URL. Without this check, "../../../someone/repo/main/x"
// would load a file from any GitHub repository.
const SLUG = /^[A-Za-z0-9_-]{1,100}$/

export function assertValidSlug(slug: string) {
  if (typeof slug !== "string" || !SLUG.test(slug)) throw new Error("Invalid slug")
}

// gray-matter runs the header of a file starting with "---js" through eval(). Never allow it.
const refuse = () => {
  throw new Error("JavaScript front matter is disabled")
}

export function parseWriteup(raw: string) {
  return matter(raw, {
    engines: { js: refuse, javascript: refuse },
  })
}

// Keep GitHub answers for 10 minutes: its API only allows 60 anonymous calls per hour.
export const GITHUB_CACHE = { next: { revalidate: 600 } }
