import { graphqlRequest } from "../api/graphql";
import type { ApprovedEventRecord } from "../models/approvedEventRecord";
import type { EventRegistrationRecord } from "../models/eventRegistrationRecord";
import type { EventRequest } from "../models/EventRequest";
import type { CreatedEventRequest } from "../models/imputs/createdEventRequest";
import type { SubmitEventRequestInput } from "../models/imputs/submitEventRequestInput";

export function submitEventRequest(
  organizerId: string,
  input: SubmitEventRequestInput
): Promise<{ submitEventRequest: CreatedEventRequest }> {
  return graphqlRequest<{ submitEventRequest: CreatedEventRequest }>(
    `
      mutation SubmitEventRequest($organizerId: ID!, $input: SubmitEventRequestInput!) {
        submitEventRequest(organizerId: $organizerId, input: $input) {
          id
          title
          status
          proposedStart
          proposedEnd
          location
          capacity
        }
      }
    `,
    { organizerId, input }
  );
}
export function getEventRequests(): Promise<{ eventRequests: EventRequest[] }> {
  return graphqlRequest<{ eventRequests: EventRequest[] }>(
    `
      query GetEventRequests {
        eventRequests {
          id
          title
          description
          eventType
          status
          proposedStart
          proposedEnd
          location
          capacity
          rejectionReason
          createdAt
          user {
            id
            fullName
            email
          }
        }
      }
    `
  );
}
export function reviewEventRequest(
  requestId: string,
  approved: boolean,
  rejectionReason?: string
): Promise<{ reviewEventRequest: EventRequest }> {
  return graphqlRequest<{ reviewEventRequest: EventRequest }>(
    `
      mutation ReviewEventRequest(
        $requestId: ID!
        $approved: Boolean!
        $rejectionReason: String
      ) {
        reviewEventRequest(
          requestId: $requestId
          approved: $approved
          rejectionReason: $rejectionReason
        ) {
          id
          title
          status
          rejectionReason
          reviewedAt
        }
      }
    `,
    { requestId, approved, rejectionReason }
  );
  
}
export function getApprovedEvents(): Promise<{
  approvedEvents: ApprovedEventRecord[];
}> {
  return graphqlRequest<{ approvedEvents: ApprovedEventRecord[] }>(`
    query GetApprovedEventsCatalog {
      approvedEvents {
        id
        isPublished
        eventRequest {
          id
          title
          description
          eventType
          proposedStart
          proposedEnd
          location
          capacity
        }
      }
    }
  `);
}
export function registerForEvent(
  userId: string,
  eventId: string
): Promise<{ registerForEvent: EventRegistrationRecord }> {
  return graphqlRequest<{ registerForEvent: EventRegistrationRecord }>(
    `
      mutation RegisterForEvent($userId: ID!, $eventId: ID!) {
        registerForEvent(userId: $userId, eventId: $eventId) {
          id
          registeredAt
          checkedIn
          status
        }
      }
    `,
    { userId, eventId }
  );
}