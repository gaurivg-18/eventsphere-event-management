import Hero from '../components/Hero.jsx';
import CategoryGrid from '../components/CategoryGrid.jsx';
import FeaturedEvents from '../components/FeaturedEvents.jsx';
import FeatureGrid from '../components/FeatureGrid.jsx';

export default function Home() {
  return (
    <>
      <Hero />
      <CategoryGrid />
      <FeaturedEvents />
      <FeatureGrid />
    </>
  );
}
