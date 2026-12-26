import "./globals.css"
export const metadata = { title: "Ruang Kerja · Project board", description: "Organize projects, track tasks and plan releases with your team.", icons:{icon:"/favicon.svg"} }
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
