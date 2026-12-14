import Navbar from './Navbar'
import Footer from './Footer'
import FindYou from '../components/FindYou'

export default function MainLayout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <div className="isolate">
        <FindYou />
        <Footer />
      </div>
    </>
  )
}
