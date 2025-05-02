/**
 * @fileOverview Data type definitions for authentication and user accounts.
 */

/**
 * Represents a User Account in the system, focusing on login and role.
 */
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'STAFF' | 'RESIDENT'; // Match backend enum casing
  status: 'ACTIVE' | 'INACTIVE'; // Match backend enum casing
}
