import type { Room3DRegistryEntry } from '../three/rooms/types';

/**
 * Modular lazy-loaded registry of all 15 THE LUMINA — A(1) 3D Room Experiences.
 * Each room imports its procedural 3D module on demand so only the active scene
 * allocates GPU geometry & materials.
 */
export const LUMINA_3D_ROOM_REGISTRY: Room3DRegistryEntry[] = [
  {
    roomNumber: '01',
    roomId: 'sim-01-living',
    plannerAliasId: 'a-living',
    name: 'Living Room',
    floorZoneLabel: 'Main Reception',
    dimensions: {
      lengthCm: 330,
      widthCm: 340,
      areaSqM: 11.22,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/livingRoom3D');
      return mod.buildLivingRoom3D;
    },
  },
  {
    roomNumber: '02',
    roomId: 'sim-02-dining',
    plannerAliasId: 'a-dining',
    name: 'Dining Room',
    floorZoneLabel: 'Central Social Core',
    dimensions: {
      lengthCm: 555,
      widthCm: 330,
      areaSqM: 18.32,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/diningRoom3D');
      return mod.buildDiningRoom3D;
    },
  },
  {
    roomNumber: '03',
    roomId: 'sim-03-bedroom-1',
    plannerAliasId: 'a-bed1',
    name: 'Bedroom 1',
    floorZoneLabel: 'North-West Suite',
    dimensions: {
      lengthCm: 440,
      widthCm: 330,
      areaSqM: 14.52,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/bedrooms3D');
      return mod.buildBedroom13D;
    },
  },
  {
    roomNumber: '04',
    roomId: 'sim-04-bedroom-2',
    plannerAliasId: 'a-bed2',
    name: 'Bedroom 2',
    floorZoneLabel: 'South-East Suite',
    dimensions: {
      lengthCm: 420,
      widthCm: 330,
      areaSqM: 13.86,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/bedrooms3D');
      return mod.buildBedroom23D;
    },
  },
  {
    roomNumber: '05',
    roomId: 'sim-05-bedroom-3',
    plannerAliasId: 'a-bed3',
    name: 'Bedroom 3',
    floorZoneLabel: 'South-West Suite',
    dimensions: {
      lengthCm: 360,
      widthCm: 330,
      areaSqM: 11.88,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/bedrooms3D');
      return mod.buildBedroom33D;
    },
  },
  {
    roomNumber: '06',
    roomId: 'sim-06-kitchen',
    plannerAliasId: 'a-kitchen',
    name: 'Kitchen',
    floorZoneLabel: 'Culinary Zone',
    dimensions: {
      lengthCm: 300,
      widthCm: 290,
      areaSqM: 8.7,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/kitchenAndUtility3D');
      return mod.buildKitchen3D;
    },
  },
  {
    roomNumber: '07',
    roomId: 'sim-07-working-area',
    plannerAliasId: 'a-warea',
    name: 'Working Area',
    floorZoneLabel: 'Utility & Laundry',
    dimensions: {
      lengthCm: 300,
      widthCm: 150,
      areaSqM: 4.5,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/kitchenAndUtility3D');
      return mod.buildWorkingArea3D;
    },
  },
  {
    roomNumber: '08',
    roomId: 'sim-08-toilet-1',
    name: 'Toilet 1',
    floorZoneLabel: 'Ensuite · Bedroom 1',
    dimensions: {
      lengthCm: 250,
      widthCm: 150,
      areaSqM: 3.75,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/bathroomRooms3D');
      return mod.buildToilet13D;
    },
  },
  {
    roomNumber: '09',
    roomId: 'sim-09-toilet-2',
    name: 'Toilet 2',
    floorZoneLabel: 'Ensuite · Bedroom 2',
    dimensions: {
      lengthCm: 240,
      widthCm: 150,
      areaSqM: 3.6,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/bathroomRooms3D');
      return mod.buildToilet23D;
    },
  },
  {
    roomNumber: '10',
    roomId: 'sim-10-toilet-3',
    name: 'Toilet 3',
    floorZoneLabel: 'Ensuite · Bedroom 3',
    dimensions: {
      lengthCm: 150,
      widthCm: 205,
      areaSqM: 3.08,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/bathroomRooms3D');
      return mod.buildToilet33D;
    },
  },
  {
    roomNumber: '11',
    roomId: 'sim-11-dressing-1',
    name: 'Dressing Room 1',
    floorZoneLabel: 'Walk-In Wardrobe · Bed 1',
    dimensions: {
      lengthCm: 190,
      widthCm: 115,
      areaSqM: 2.19,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/dressingRooms3D');
      return mod.buildDressingRoom13D;
    },
  },
  {
    roomNumber: '12',
    roomId: 'sim-12-dressing-2',
    name: 'Dressing Room 2',
    floorZoneLabel: 'Walk-In Wardrobe · Bed 2',
    dimensions: {
      lengthCm: 145,
      widthCm: 150,
      areaSqM: 2.18,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/dressingRooms3D');
      return mod.buildDressingRoom23D;
    },
  },
  {
    roomNumber: '13',
    roomId: 'sim-13-balcony-1',
    plannerAliasId: 'a-balcony',
    name: 'Balcony 1',
    floorZoneLabel: 'Dining Terrace Balcony',
    dimensions: {
      lengthCm: 150,
      widthCm: 330,
      areaSqM: 4.95,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/balconyRooms3D');
      return mod.buildBalcony13D;
    },
  },
  {
    roomNumber: '14',
    roomId: 'sim-14-balcony-2',
    name: 'Balcony 2',
    floorZoneLabel: 'Bedroom 2 Outlook',
    dimensions: {
      lengthCm: 120,
      widthCm: 280,
      areaSqM: 3.36,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/balconyRooms3D');
      return mod.buildBalcony23D;
    },
  },
  {
    roomNumber: '15',
    roomId: 'sim-15-balcony-3',
    name: 'Balcony 3',
    floorZoneLabel: 'Bedroom 1 Outlook',
    dimensions: {
      lengthCm: 110,
      widthCm: 210,
      areaSqM: 2.31,
      clearHeightCm: 280,
      isProvisionalHeight: true,
    },
    status: 'ready',
    loadBuilder: async () => {
      const mod = await import('../three/rooms/balconyRooms3D');
      return mod.buildBalcony33D;
    },
  },
];

export function findRoom3DEntry(roomIdOrAlias: string): Room3DRegistryEntry | undefined {
  return LUMINA_3D_ROOM_REGISTRY.find(
    (entry) => entry.roomId === roomIdOrAlias || entry.plannerAliasId === roomIdOrAlias
  );
}

export function hasInteractive3DRoom(roomIdOrAlias: string): boolean {
  const entry = findRoom3DEntry(roomIdOrAlias);
  return Boolean(entry && entry.status === 'ready' && entry.loadBuilder);
}
