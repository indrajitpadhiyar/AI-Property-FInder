import Navbar from './Navbar'
import Footer from './Footer'
import FindYou from '../components/FindYou'

export default function MainLayout({ children, session, onLoginClick, onLogout }) {
  return (
    <>
      <Navbar session={session} onLoginClick={onLoginClick} onLogout={onLogout} />
      <main>{children}</main>
      <div className="isolate">
        <FindYou />
        <Footer />
      </div>
    </>
  )
}
