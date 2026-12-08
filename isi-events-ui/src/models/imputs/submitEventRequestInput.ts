export interface SubmitEventRequestInput {
  title: string;
  description: string;
  eventType: "WORKSHOP" | "JPO" | "HACKATHON";
  proposedStart: string;
  proposedEnd: string;
  location: string;
  capacity: number;
}