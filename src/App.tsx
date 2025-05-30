import Navbar from './components/layout/Navbar';
import Hero from './components/sections/Hero';
import About from './components/sections/About';
import Experience from './components/sections/Experience';
import Education from './components/sections/Education';
import Skills from './components/sections/Skills';
import Footer from './components/layout/Footer';
import GlobalStyles from './styles/GlobalStyles';
import CustomCursor from './components/common/CustomCursor';

function App() {
  return (
    <>
      <GlobalStyles />
      <CustomCursor />
      <Navbar />
      <main>
        <Hero />
        <About />
        <Experience />
        <Education />
        <Skills />
      </main>
      <Footer />
    </>
  );
}

export default App;
