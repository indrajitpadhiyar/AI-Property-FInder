import MainLayout from '../layouts/MainLayout'
import HeroSection from '../components/HeroSection'
import MumbaiScene from '../components/MumbaiScene'
import NextMove from '../components/NextMove'
import Services from '../components/Services'
import Support from '../components/Support'
import Resources from '../components/Resources'

export default function Home({ session, onLoginClick, onLogout }) {
  return (
    <MainLayout session={session} onLoginClick={onLoginClick} onLogout={onLogout}>
      <HeroSection />
      <MumbaiScene />
      <NextMove />
      <Services />
      <Support />
      <Resources />
    </MainLayout>
  )
}
