import { assertValidSlug, parseWriteup, GITHUB_CACHE } from "./writeup"

interface GitHubTreeItem {
  type: string
  path: string
}

export async function fetchBlogFromGitHub(slug: string) {
  assertValidSlug(slug)
  const url = `https://raw.githubusercontent.com/AtomikPunch/Blog_Writeup/main/${slug}.md`
  const res = await fetch(url, GITHUB_CACHE)

  if (!res.ok) throw new Error("Failed to fetch blog markdown")

  const raw = await res.text()
  const { data: metadata, content } = parseWriteup(raw)

  // Transform relative image URLs to GitHub raw URLs
  const transformedContent = content.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (match, altText, imagePath) => {
      // If it's already a full URL, keep it as is
      if (imagePath.startsWith('http')) {
        return match
      }
      
      // If it's a relative path, convert to GitHub raw URL
      const cleanPath = imagePath.replace(/^\.\//, '') // Remove ./ if present
      const githubRawUrl = `https://raw.githubusercontent.com/AtomikPunch/Blog_Writeup/main/${cleanPath}`
      
      return `![${altText}](${githubRawUrl})`
    }
  )

  return { metadata, content: transformedContent }
}

export async function fetchBlogSlugs(): Promise<string[]> {
  try {
    // Step 1: Get the main branch reference
    const refResponse = await fetch('https://api.github.com/repos/AtomikPunch/Blog_Writeup/git/refs/heads/main', GITHUB_CACHE)
    if (!refResponse.ok) {
      throw new Error(`Failed to fetch main branch: ${refResponse.status}`)
    }
    const refData = await refResponse.json()
    const commitSha = refData.object.sha

    // Step 2: Get the commit to find the tree SHA
    const commitResponse = await fetch(`https://api.github.com/repos/AtomikPunch/Blog_Writeup/git/commits/${commitSha}`, GITHUB_CACHE)
    if (!commitResponse.ok) {
      throw new Error(`Failed to fetch commit: ${commitResponse.status}`)
    }
    const commitData = await commitResponse.json()
    const treeSha = commitData.tree.sha

    // Step 3: Get the tree with all files recursively
    const treeResponse = await fetch(`https://api.github.com/repos/AtomikPunch/Blog_Writeup/git/trees/${treeSha}?recursive=1`, GITHUB_CACHE)
    if (!treeResponse.ok) {
      throw new Error(`Failed to fetch tree: ${treeResponse.status}`)
    }
    const treeData = await treeResponse.json()

    // Step 4: Filter for markdown files in the root directory and extract slugs
    const slugs = treeData.tree
      .filter((item: GitHubTreeItem) => 
        item.type === 'blob' && 
        item.path.endsWith('.md') && 
        !item.path.includes('/') // Only files in root directory
      )
      .map((item: GitHubTreeItem) => item.path.replace('.md', ''))

    return slugs
  } catch (error) {
    console.error('Error fetching blog slugs:', error)
    // Fallback to hardcoded slugs if API fails
    return [
      "introduction-pentest-web",
      "outils-forensics-essentiels",
      "analyse-malware-statique",
      "cryptographie-moderne-ctf",
      "securite-containers-docker"
    ]
  }
} 