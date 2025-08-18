import { Header } from '@/components/header';
import { DiseaseDetector } from '@/components/disease-detector';
import { WeatherInfo } from '@/components/weather-info';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2">
            <DiseaseDetector />
          </div>
          <div className="lg:col-span-1">
            <WeatherInfo />
          </div>
        </div>
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        AgriAssist | Built with Next.js for modern farming.
      </footer>
    </div>
  );
}
