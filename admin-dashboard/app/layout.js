import './globals.css'

export const metadata = {
  title: 'SME Ops Admin',
  description: 'Admin Dashboard for Managing All Clients',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}