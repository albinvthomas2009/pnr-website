export interface RoomVisualisationAsset {
  id: string;
  title: string;
  imageUrl: string;
  caption: string;
  alt: string;
}

export const CONCEPT_VISUALISATION_LABEL = 'Interior Concept';

export const CONCEPT_VISUALISATION_DISCLAIMER = 'Interior Concept';

/**
 * Reusable room-to-visualisation registry keyed by apartment variant ID and room ID.
 * Paths resolve from /public/assets/lumina/rooms/a1/ via Vite static serving (/assets/...).
 */
export const ROOM_VISUALISATIONS_BY_VARIANT: Record<
  string,
  Record<string, RoomVisualisationAsset[]>
> = {
  'type-a-floors-4-12': {
    'a-living': [
      {
        id: 'a1-living-1',
        title: 'Living Room Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/01_living_room.jpg`,
        caption: 'Living Room · 330 × 340 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Living Room',
      },
    ],
    'a-dining': [
      {
        id: 'a1-dining-1',
        title: 'Dining Room Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/02_dining_room.jpg`,
        caption: 'Dining Room · 555 × 330 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Dining Room',
      },
    ],
    'a-bed1': [
      {
        id: 'a1-bed1-1',
        title: 'Bedroom 1 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/03_bedroom_1.jpg`,
        caption: 'Bedroom 1 · 440 × 330 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Bedroom 1',
      },
    ],
    'a-bed2': [
      {
        id: 'a1-bed2-1',
        title: 'Bedroom 2 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/04_bedroom_2.jpg`,
        caption: 'Bedroom 2 · 420 × 330 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Bedroom 2',
      },
    ],
    'a-bed3': [
      {
        id: 'a1-bed3-1',
        title: 'Bedroom 3 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/05_bedroom_3.jpg`,
        caption: 'Bedroom 3 · 360 × 330 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Bedroom 3',
      },
    ],
    'a-kitchen': [
      {
        id: 'a1-kitchen-1',
        title: 'Kitchen Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/06_kitchen.jpg`,
        caption: 'Kitchen · 300 × 290 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Kitchen',
      },
    ],
    'a-warea': [
      {
        id: 'a1-warea-1',
        title: 'Working Area Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/07_working_area.jpg`,
        caption: 'Working Area · 300 × 150 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Working Area',
      },
    ],
    'a-toilet1': [
      {
        id: 'a1-toilet1-1',
        title: 'Toilet 1 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/08_toilet_1.jpg`,
        caption: 'Toilet 1 · 250 × 150 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Toilet 1',
      },
    ],
    'a-toilet2': [
      {
        id: 'a1-toilet2-1',
        title: 'Toilet 2 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/09_toilet_2.jpg`,
        caption: 'Toilet 2 · 240 × 150 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Toilet 2',
      },
    ],
    'a-toilet3': [
      {
        id: 'a1-toilet3-1',
        title: 'Toilet 3 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/10_toilet_3.jpg`,
        caption: 'Toilet 3 · 150 × 205 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Toilet 3',
      },
    ],
    'a-dress1': [
      {
        id: 'a1-dress1-1',
        title: 'Dressing Room 1 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/11_dressing_room_1.jpg`,
        caption: 'Dressing Room 1 · 190 × 115 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Dressing Room 1',
      },
    ],
    'a-dress2': [
      {
        id: 'a1-dress2-1',
        title: 'Dressing Room 2 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/12_dressing_room_2.jpg`,
        caption: 'Dressing Room 2 · 145 × 150 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Dressing Room 2',
      },
    ],
    'a-balcony': [
      {
        id: 'a1-balcony-1',
        title: 'Balcony 1 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/13_balcony_1.jpg`,
        caption: 'Balcony 1 · 150 × 330 cm',
        alt: 'Interior Concept of THE LUMINA — A(1) Balcony 1',
      },
      {
        id: 'a1-balcony-2',
        title: 'Balcony 2 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/14_balcony_2.jpg`,
        caption: 'Balcony 2 · Conceptual View',
        alt: 'Interior Concept of THE LUMINA — A(1) Balcony 2',
      },
      {
        id: 'a1-balcony-3',
        title: 'Balcony 3 Concept',
        imageUrl: `${import.meta.env.BASE_URL}assets/lumina/rooms/a1/15_balcony_3.jpg`,
        caption: 'Balcony 3 · Conceptual View',
        alt: 'Interior Concept of THE LUMINA — A(1) Balcony 3',
      },
    ],
  },
};

export function getRoomVisualisations(
  variantId: string,
  roomId: string
): RoomVisualisationAsset[] {
  return ROOM_VISUALISATIONS_BY_VARIANT[variantId]?.[roomId] ?? [];
}

export function getAllRegisteredRoomVisualisations(): RoomVisualisationAsset[] {
  return Object.values(ROOM_VISUALISATIONS_BY_VARIANT).flatMap((roomMap) =>
    Object.values(roomMap).flat()
  );
}
