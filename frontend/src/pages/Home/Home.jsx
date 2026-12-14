import HeroSection from '../../components/HeroSection/HeroSection'
import MumbaiScene from '../../components/MumbaiScene/MumbaiScene'
import NextMove from '../../components/NextMove/NextMove'
import Services from '../../components/Services'
import Support from '../Support/Support'
import Resources from '../../components/Resources'
import FindYou from '../../components/FindYou'
import Footer from '../../components/Footer'
import Navbar from '../../components/Navbar'

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <MumbaiScene />
        <NextMove />
        <Services />
        <Support />
        <Resources />
      </main>
      <div className="isolate">
        <FindYou />
        <Footer />
      </div>
    </>
  )
}
