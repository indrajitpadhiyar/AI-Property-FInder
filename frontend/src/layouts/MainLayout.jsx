import Footer from './Footer'
import FindYou from '../components/FindYou'

export default function MainLayout({ children }) {
  return (
    <>
      <main>{children}</main>
      <div className="isolate">
        <FindYou />
        <Footer />
      </div>
    </>
  )
}
