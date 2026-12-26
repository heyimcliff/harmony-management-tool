import { palette } from "./palette"

// Standalone icons cannot inherit CSS variables from the document.
const background = palette["--palette-600"]
const foreground = palette["--palette-50"]
const accent = palette["--palette-200"]

const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">
 <rect width="48" height="48" rx="13" fill="${background}"/>
 <path fill="${foreground}" d="M5 16C5 10.48 9.48 6 15 6h1v15c4.7 0 7.6-1.1 10.7-3.5l4.1-3.3v11.1C25.8 29.3 21.7 31 16 31v1c0 5.52-4.48 10-10 10H5Z"/>
 <path fill="${accent}" d="M32 16c0-5.52 4.48-10 10-10h1v26c0 5.52-4.48 10-10 10h-1V27c-4.7 0-7.6 1.1-10.7 3.5l-4.1 3.3V22.7C22.2 18.7 26.3 17 32 17Z"/>
 <path fill="${background}" d="M16 20.2c6 0 9.1-4.5 16-4.5v2.4c-6.2 0-9.3 4.5-16 4.5Zm0 9.7c6.2 0 9.3-4.5 16-4.5v2.4c-6 0-9.1 4.5-16 4.5Z"/>
</svg>`

export const brandIcon = "data:image/svg+xml," + encodeURIComponent(mark)
