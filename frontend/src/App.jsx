import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import Lend from './pages/Lend';
import Borrow from './pages/Borrow';
import Liquidate from './pages/Liquidate';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background text-white flex flex-col">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/lend" element={<Lend />} />
            <Route path="/borrow" element={<Borrow />} />
            <Route path="/liquidate" element={<Liquidate />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;



