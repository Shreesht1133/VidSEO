import Navbar from './components/Navbar';
import UploadCard from './components/UploadCard';

export default function App() {
  return (
    <div className="bg-zinc-950 min-h-screen text-white">
      <Navbar />
      
      <main className="p-6">
        <UploadCard />
      </main>
    </div>
  );
}