export type Destination = { id: string; name: string; province: string; regency: string; category: string; summary: string };
export type Event = {
  id: string; title: string; description: string; meetingPoint: string; startAt: string;
  isSample?: boolean; spotsLeft: number | null; registrationOpen: boolean; destination: Destination;
};
export type DestinationDetail = Destination & { overview: string; etiquette: string[]; events: Event[] };
