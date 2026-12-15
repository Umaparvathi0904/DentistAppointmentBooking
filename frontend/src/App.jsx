import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { BookingPage } from './pages/BookingPage';
import { ReceptionPage } from './pages/ReceptionPage';

export function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<BookingPage />} />
        <Route path="/reception" element={<ReceptionPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}

export default App;
