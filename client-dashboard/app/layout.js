import './globals.css'

export const metadata = {
  title: 'SME Ops Dashboard',
  description: 'Business Management Dashboard',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}