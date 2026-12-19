import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { APARTMENT_VARIANTS, type ApartmentVariant } from './data/luminaProject';
import { Residence, visitSpace, type Visit } from './residence/Residence';
import { plansFor } from './residence/levels';
import { variantFloors, type Level } from './residence/plan';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProjectOverviewSection } from './components/ProjectOverviewSection';
import { ApartmentConfigurationsSection } from './components/ApartmentConfigurationsSection';
import { FloorPlanExplorerSection } from './components/FloorPlanExplorerSection';
import { ApartmentComparisonSection } from './components/ApartmentComparisonSection';
import { SpacePlannerSection } from './components/SpacePlannerSection';
import { BookingSimulationSection } from './components/BookingSimulationSection';
import { BuildingOverviewSection } from './components/BuildingOverviewSection';
import { FacilitiesSection } from './components/FacilitiesSection';
import { Footer } from './components/Footer';

export interface ViewingBookingContext {
  floor: Level;
  drawingId?: string;
  roomNumber?: string;
  roomName?: string;
}

export default function App() {
  const [activeVariantId, setActiveVariantId] = useState<string>(APARTMENT_VARIANTS[0].id);
  const [plannerRoomId, setPlannerRoomId] = useState<string>(APARTMENT_VARIANTS[0].rooms[0]?.id ?? '');
  const [selectedFloor, setSelectedFloor] = useState<Level>('04');
  const [visit, setVisit] = useState<Visit>({ level: '04' });
  const [bookingContext, setBookingContext] = useState<ViewingBookingContext | null>(null);

  function scrollToSection(id: string) {
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      }),
    );
  }
  function navigate(v: Visit) {
    setVisit(v);
    scrollToSection('simulator');
  }
  function enterFloor(level: Level) {
    navigate({ level, plan: plansFor(level)[0] });
  }
  function tourVariant(variant: ApartmentVariant) {
    const allowed = variantFloors(variant.id);
    const level = allowed.includes(visit.level) ? visit.level : allowed[0];
    setActiveVariantId(variant.id);
    navigate({ level, plan: plansFor(level).find((p) => p.id === variant.id) });
  }
  function handleNavigateResidence() {
    navigate({ level: visit.level });
  }
  function handleExploreVariantById(id: string) {
    setActiveVariantId(id);
    scrollToSection('floor-plan-explorer');
  }
  function handleExploreVariant(variant: ApartmentVariant) {
    handleExploreVariantById(variant.id);
  }
  function openRoom(id: string) {
    const allowed = variantFloors(activeVariantId);
    const level = allowed.includes(visit.level) ? visit.level : allowed[0];
    navigate(visitSpace(level, id, activeVariantId));
  }
  function handleOpenRoomInPlanner(variantId: string, roomId: string) {
    setActiveVariantId(variantId);
    setPlannerRoomId(roomId);
    scrollToSection('space-planner');
  }
  function book(v: Visit, roomNumber?: string) {
    setVisit({ ...v, room: undefined });
    const variantId = v.plan?.variant;
    if (variantId) {
      setActiveVariantId(variantId);
      setSelectedFloor(v.level);
    }
    setBookingContext({ floor: v.level, drawingId: v.plan?.id, roomName: v.room?.name, roomNumber });
    scrollToSection('booking-demo');
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-white text-[#231F20]">
        <Navbar onNavigateResidence={handleNavigateResidence} />
        <main>
          <HeroSection enterFloor={enterFloor} onEnterResidence={handleNavigateResidence} />
          <Residence
            value={visit}
            change={setVisit}
            booking={book}
            technical={handleExploreVariantById}
            planner={(id, room) => {
              setVisit({ ...visit, room: undefined });
              handleOpenRoomInPlanner(id, room);
            }}
          />
          <FacilitiesSection open={navigate} />
          <ProjectOverviewSection />
          <ApartmentConfigurationsSection onTour={tourVariant} onSelectVariant={handleExploreVariant} />
          <FloorPlanExplorerSection
            selectedVariantId={activeVariantId}
            onSelectVariantId={setActiveVariantId}
            onOpenRoomInPlanner={handleOpenRoomInPlanner}
            onOpenInteractiveRoom3D={openRoom}
          />
          <ApartmentComparisonSection onSelectForExplorer={handleExploreVariantById} />
          <SpacePlannerSection
            activeVariantId={activeVariantId}
            activeRoomId={plannerRoomId}
            onChangeVariantId={setActiveVariantId}
            onChangeRoomId={setPlannerRoomId}
          />
          <BookingSimulationSection
            selectedVariantId={activeVariantId}
            onSelectVariantId={setActiveVariantId}
            selectedFloor={selectedFloor}
            onSelectFloor={setSelectedFloor}
            bookingContext={bookingContext}
            onClearBookingContext={() => setBookingContext(null)}
          />
          <BuildingOverviewSection onEnterResidence={handleNavigateResidence} />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
