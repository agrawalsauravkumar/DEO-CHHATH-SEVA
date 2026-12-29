import { apiUrl } from './apiUrl';
import { apiBlobRequest, apiRequest } from './apiClient';
import { VERIFIED_TEAM_MEMBERS } from '../config/verifiedTeam';

export interface TeamMember {
  id: string;
  fullName: string;
  designation: string;
  biography?: string;
  isDemo: boolean;
  isPublished?: boolean;
  hasPhoto?: boolean;
  photoPermissionConfirmed?: boolean;
  photoUrl: string;
  adminPhotoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface TeamMembersResponse {
  members: TeamMember[];
  containsDemo?: boolean;
}

interface TeamMemberResponse {
  success: boolean;
  member: TeamMember;
  warning?: string;
}

export const DEFAULT_VERIFIED_TEAM_MEMBERS: TeamMember[] = VERIFIED_TEAM_MEMBERS.map((m) => ({
  id: m.id,
  fullName: m.fullName,
  designation: m.designation,
  isDemo: false,
  isPublished: true,
  hasPhoto: true,
  photoPermissionConfirmed: true,
  photoUrl: m.photoPath,
  adminPhotoUrl: m.photoPath,
  createdAt: m.createdAt,
  updatedAt: m.updatedAt,
}));

export const DEFAULT_DEMO_TEAM_MEMBERS: TeamMember[] = DEFAULT_VERIFIED_TEAM_MEMBERS;

export const TeamService = {
  async getPublicMembers(): Promise<TeamMembersResponse> {
    try {
      const result = await apiRequest<TeamMembersResponse>('/api/team', { cache: 'no-store' });
      if (result && Array.isArray(result.members)) {
        return {
          members: result.members,
          containsDemo: Boolean(result.containsDemo),
        };
      }
    } catch {
      // Backend unreachable or offline; display verified bundled leadership list
    }

    return {
      members: [...DEFAULT_VERIFIED_TEAM_MEMBERS],
      containsDemo: false,
    };
  },

  async getAdminMembers(): Promise<{ members: TeamMember[] }> {
    const result = await apiRequest<{ members: TeamMember[] }>(
      '/api/team/admin',
      { cache: 'no-store' },
      true
    );
    return {
      members: Array.isArray(result?.members) ? result.members : [],
    };
  },

  async createMember(fields: { fullName: string; designation: string; biography?: string }): Promise<TeamMemberResponse> {
    return apiRequest<TeamMemberResponse>(
      '/api/team/admin',
      {
        method: 'POST',
        body: JSON.stringify(fields),
      },
      true
    );
  },

  async updateMember(
    id: string,
    fields: { fullName: string; designation: string; biography?: string; isDemo: boolean }
  ): Promise<TeamMemberResponse> {
    return apiRequest<TeamMemberResponse>(
      `/api/team/admin/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(fields),
      },
      true
    );
  },

  async uploadPhoto(
    id: string,
    photo: File,
    permissionConfirmed: boolean
  ): Promise<TeamMemberResponse> {
    const normalizedType = photo.type === 'image/jpg' ? 'image/jpeg' : (photo.type || 'image/jpeg');
    return apiRequest<TeamMemberResponse>(
      `/api/team/admin/${id}/photo`,
      {
        method: 'POST',
        headers: {
          'Content-Type': normalizedType,
          'X-Photo-Permission-Confirmed': String(permissionConfirmed),
        },
        body: photo,
      },
      true
    );
  },

  async getAdminPhoto(id: string): Promise<Blob> {
    return apiBlobRequest(`/api/team/admin/${id}/photo`);
  },

  async setPublished(id: string, isPublished: boolean): Promise<TeamMemberResponse> {
    return apiRequest<TeamMemberResponse>(
      `/api/team/admin/${id}/publish`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isPublished }),
      },
      true
    );
  },

  async deleteMember(id: string): Promise<{ success: boolean; warning?: string }> {
    return apiRequest<{ success: boolean; warning?: string }>(
      `/api/team/admin/${id}`,
      {
        method: 'DELETE',
      },
      true
    );
  },

  getPhotoUrl(member: TeamMember, admin = false): string {
    if (admin && member.adminPhotoUrl) {
      return member.adminPhotoUrl.startsWith('/api/')
        ? apiUrl(member.adminPhotoUrl as `/api/${string}`)
        : member.adminPhotoUrl;
    }
    if (member.photoUrl) {
      if (member.photoUrl.startsWith('/api/')) {
        const hasVersion = member.photoUrl.includes('?v=');
        const suffix = !hasVersion && member.updatedAt ? `?v=${encodeURIComponent(member.updatedAt)}` : '';
        return apiUrl(`${member.photoUrl}${suffix}` as `/api/${string}`);
      }
      if (
        member.photoUrl.startsWith('data:') ||
        member.photoUrl.startsWith('blob:') ||
        member.photoUrl.startsWith('http://') ||
        member.photoUrl.startsWith('https://') ||
        member.photoUrl.startsWith('/')
      ) {
        return member.photoUrl;
      }
    }
    const version = member.updatedAt ? `?v=${encodeURIComponent(member.updatedAt)}` : '';
    return admin
      ? apiUrl(`/api/team/admin/${member.id}/photo${version}`)
      : apiUrl(`/api/team/${member.id}/photo${version}`);
  },
};
