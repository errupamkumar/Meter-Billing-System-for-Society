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
  role: 'admin' | 'staff' | 'user';
  status: 'active' | 'inactive';
  // Potentially add lastLogin, passwordHash (server-side only), etc.
}
