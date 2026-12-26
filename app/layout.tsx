import "./globals.css"
export const metadata = { title: "Harmony · Project board", description: "Organize projects, track tasks and plan releases with your team.", icons:{icon:"/harmony.svg"} }
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
