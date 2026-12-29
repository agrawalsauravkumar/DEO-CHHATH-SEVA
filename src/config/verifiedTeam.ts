/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VerifiedTeamSeedMember {
  id: string;
  fullName: string;
  designation: string;
  photoPath: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Verified official leadership team members for NEXTGEN DEVBHOOMI FOUNDATION.
 * These carry stable UUIDs so Administrators can edit, replace photos, unpublish,
 * or delete them directly from the Admin Panel and persist changes live on the server.
 */
export const VERIFIED_TEAM_MEMBERS: readonly VerifiedTeamSeedMember[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    fullName: 'Saurav Agrawal',
    designation: 'Founder & CEO | Visionary Director',
    photoPath: '/images/team/saurav-agrawal.jpg?v=3',
    createdAt: '2026-10-01T06:00:01.000Z',
    updatedAt: '2026-12-29T05:25:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    fullName: 'Sushil Kumar',
    designation: 'Head of Technical Infrastructure',
    photoPath: '/images/team/sushil-kumar.jpg',
    createdAt: '2026-10-01T06:00:02.000Z',
    updatedAt: '2026-12-29T04:40:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    fullName: 'Aashish Gulshan',
    designation: 'Head of Training & Placement Development',
    photoPath: '/images/team/aashish-gulshan.jpg',
    createdAt: '2026-10-01T06:00:03.000Z',
    updatedAt: '2026-12-29T04:35:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    fullName: 'Ujjwal Singh',
    designation: 'Head of Technology & Innovation',
    photoPath: '/images/team/ujjwal-singh.jpg?v=2',
    createdAt: '2026-10-01T06:00:04.000Z',
    updatedAt: '2026-12-29T04:20:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    fullName: 'Vikash Pandey',
    designation: 'Head of Technology & Education Architect',
    photoPath: '/images/team/vikash-pandey.jpg',
    createdAt: '2026-10-01T06:00:05.000Z',
    updatedAt: '2026-12-29T07:20:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000006',
    fullName: 'Anushka Shrivastava',
    designation: 'QA Analyst',
    photoPath: '/images/team/female-avatar-indigo.svg',
    createdAt: '2026-10-01T06:00:06.000Z',
    updatedAt: '2026-12-29T10:20:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000007',
    fullName: 'To Be Added',
    designation: 'Team Position #7',
    photoPath: '/images/team/female-avatar-terracotta.svg',
    createdAt: '2026-10-01T06:00:07.000Z',
    updatedAt: '2026-12-29T10:20:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000008',
    fullName: 'To Be Added',
    designation: 'Team Position #8',
    photoPath: '/images/team/female-avatar-teal.svg',
    createdAt: '2026-10-01T06:00:08.000Z',
    updatedAt: '2026-12-29T10:20:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000009',
    fullName: 'Shubham Kumar',
    designation: 'Lead of Media Community',
    photoPath: '/images/team/shubham-kumar.jpg',
    createdAt: '2026-10-01T06:00:09.000Z',
    updatedAt: '2026-12-29T04:02:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000010',
    fullName: 'Ashutosh Kumar',
    designation: 'Lead of Events & Campaigns',
    photoPath: '/images/team/ashutosh-kumar.jpg?v=2',
    createdAt: '2026-10-01T06:00:10.000Z',
    updatedAt: '2026-12-29T08:05:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000011',
    fullName: 'Subham Shoundik',
    designation: 'Lead of Community Development',
    photoPath: '/images/team/subham-shoundik.jpg',
    createdAt: '2026-10-01T06:00:11.000Z',
    updatedAt: '2026-12-29T04:29:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000012',
    fullName: 'Rohit Kumar',
    designation: 'Lead of Volunteer Community',
    photoPath: '/images/team/rohit-kumar.jpg',
    createdAt: '2026-10-01T06:00:12.000Z',
    updatedAt: '2026-12-29T04:46:00.000Z',
  },
];
