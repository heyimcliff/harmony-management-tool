import "./globals.css"
export const metadata = { title: "Ruang Kerja · Papan proyek", description: "Kelola proyek, prioritas, dan tugas freelance.", icons:{icon:"/favicon.svg"} }
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="id"><body>{children}</body></html>}
