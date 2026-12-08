export interface EventRequest {
  id: string;
  title: string;
  description?: string;
  eventType?: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  proposedStart?: string;
  proposedEnd?: string;
  location: string;
  capacity: number;
  rejectionReason?: string | null;
  createdAt?: string;
  user?: {
    id: string;
    fullName?: string;
    email?: string;
  };
}