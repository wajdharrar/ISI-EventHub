export interface User {
  id: string;
  fullName: string;
  email: string;
  isExternalParticipant: boolean;
  university: string;
  affiliation: string;
  password:string;
  role: "PARTICIPANT" | "ORGANIZER" | "ADMIN";
}