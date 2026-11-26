// Files in public/ are served under the site's base path, which is a sub-path
// such as /DLCwebsite/ on GitHub Pages until a custom domain is set.
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`
