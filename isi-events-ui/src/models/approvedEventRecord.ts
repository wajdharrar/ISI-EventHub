export interface ApprovedEventRecord {
  id: string;
  isPublished: boolean | null;
  eventRequest: {
    id: string;
    title: string;
    description: string;
    eventType: string;
    proposedStart: string;
    proposedEnd: string;
    location: string;
    capacity: number;
  };
}