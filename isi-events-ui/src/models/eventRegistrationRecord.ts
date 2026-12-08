export interface EventRegistrationRecord {
  id: string;
  registeredAt: string | null;
  checkedIn: boolean | null;
  status: string;
  user?: {
    id: string;
    fullName: string;
    email: string;
  };
  event?: {
    id: string;
  };
}