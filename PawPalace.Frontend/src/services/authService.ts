import type {
  ApiResponse,
  AuthResponseDto,
  LoginRequestDto,
  MemberDto,
  MemberTier,
  RegisterRequestDto,
  UserRole,
} from '@/types';
import {
  buildApiResponse,
  fetchApi,
  getStoredAuthToken,
  MEMBER_SESSION_STORAGE_KEY,
  MOCK_MODE,
  notifyDataSync,
  readLocalRepository,
  setAdminAuthToken,
  setRoleCookie,
  subscribeDataSync,
  writeLocalRepository,
} from './apiClient';

export const MEMBERS_STORAGE_KEY = 'pawpalace_members_v1';
export const AUTH_SESSION_STORAGE_KEY = MEMBER_SESSION_STORAGE_KEY;

interface StoredMemberRecord extends MemberDto {
  password: string;
}

export const MEMBER_TIER_RULES: Record<
  MemberTier,
  {
    minPoints: number;
    nextTier: MemberTier | null;
    nextTierPoints: number | null;
    discountPercent: number;
    label: string;
  }
> = {
  Silver: {
    minPoints: 0,
    nextTier: 'Gold',
    nextTierPoints: 500,
    discountPercent: 5,
    label: 'Hạng Bạc (Silver)',
  },
  Gold: {
    minPoints: 500,
    nextTier: 'Diamond',
    nextTierPoints: 1500,
    discountPercent: 10,
    label: 'Hạng Vàng (Gold)',
  },
  Diamond: {
    minPoints: 1500,
    nextTier: null,
    nextTierPoints: null,
    discountPercent: 15,
    label: 'Hạng Kim Cương (Diamond)',
  },
};

export function resolveTierAndDiscount(points: number): {
  tier: MemberTier;
  discountPercent: number;
} {
  if (points >= 1500) {
    return { tier: 'Diamond', discountPercent: 15 };
  }
  if (points >= 500) {
    return { tier: 'Gold', discountPercent: 10 };
  }
  return { tier: 'Silver', discountPercent: 5 };
}

export const DEMO_ACCOUNT_CREDENTIALS = {
  identifier: '0901234567',
  password: 'pawpalace123',
};

const SEED_MEMBERS: StoredMemberRecord[] = [
  {
    id: 'mem-demo-01',
    memberCode: 'PP-MEM-2026',
    fullName: 'Nguyễn Trọng Nghĩa',
    phone: '0901234567',
    email: 'nghia@pawpalace.vn',
    password: 'pawpalace123',
    petName: 'Mochi',
    petSpecies: 'dog',
    points: 150,
    tier: 'Silver',
    discountPercent: 5,
    role: 'member',
    joinedAt: '2026-10-15T09:00:00Z',
    pointHistory: [
      {
        id: 'ph-03',
        title: 'Hoàn thành Combo Tắm Vệ Sinh Toàn Diện',
        description: 'Tích điểm dịch vụ Spa cho bé Mochi',
        pointsDelta: 30,
        category: 'spa',
        createdAt: '2026-11-20T14:30:00Z',
      },
      {
        id: 'ph-02',
        title: 'Mua Hạt Royal Canin Mini Adult 2kg',
        description: 'Tích điểm đơn hàng cửa hàng PawPalace',
        pointsDelta: 20,
        category: 'shop',
        createdAt: '2026-11-08T10:15:00Z',
      },
      {
        id: 'ph-01',
        title: 'Quà tặng chào mừng Thành viên mới',
        description: 'Thưởng kích hoạt tài khoản PawPalace Club',
        pointsDelta: 100,
        category: 'bonus',
        createdAt: '2026-10-15T09:00:00Z',
      },
    ],
  },
];

function stripPassword(record: StoredMemberRecord): MemberDto {
  const { password: _password, ...member } = record;
  void _password;
  return member;
}

function resolveUserRole(session: AuthResponseDto): UserRole {
  const rawRole = session.role || session.member?.role || session.user?.role;
  return rawRole === 'admin' ? 'admin' : 'customer';
}

function persistAuthSession(session: AuthResponseDto): AuthResponseDto {
  const role = resolveUserRole(session);
  const accessToken = session.accessToken || session.token || '';
  const normalizedMember: MemberDto = {
    ...session.member,
    role,
    pointHistory: session.member?.pointHistory ?? [],
  };

  const normalizedSession: AuthResponseDto = {
    ...session,
    role,
    accessToken,
    token: accessToken,
    member: normalizedMember,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        AUTH_SESSION_STORAGE_KEY,
        JSON.stringify(normalizedSession)
      );
      setAdminAuthToken(role === 'admin' ? accessToken : null);
      setRoleCookie(role);
      notifyDataSync(AUTH_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  return normalizedSession;
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    setAdminAuthToken(null);
    setRoleCookie(null);
    notifyDataSync(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function readCachedSession(): AuthResponseDto | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthResponseDto;
    return parsed?.member ? parsed : null;
  } catch {
    return null;
  }
}

interface IAuthRepository {
  login(payload: LoginRequestDto): Promise<ApiResponse<AuthResponseDto | null>>;
  register(
    payload: RegisterRequestDto
  ): Promise<ApiResponse<AuthResponseDto | null>>;
  getCurrentMember(): Promise<ApiResponse<MemberDto | null>>;
  logout(): Promise<ApiResponse<boolean>>;
}

const mockAuthRepository: IAuthRepository = {
  async login(payload: LoginRequestDto) {
    const normalizedId = payload.identifier.trim().toLowerCase();

    if (
      (normalizedId === 'admin' ||
        normalizedId === 'admin@pawpalace.vn' ||
        normalizedId === '02838886868') &&
      (payload.password === 'Admin@123' || payload.password === 'admin')
    ) {
      const adminMember: MemberDto = {
        id: 'admin-mock-01',
        memberCode: 'PP-ADMIN',
        fullName: 'Quản trị viên PawPalace',
        phone: '02838886868',
        email: 'admin@pawpalace.vn',
        points: 2000,
        tier: 'Diamond',
        discountPercent: 15,
        role: 'admin',
        joinedAt: new Date().toISOString(),
        pointHistory: [],
      };
      const session = persistAuthSession({
        member: adminMember,
        role: 'admin',
        accessToken: `mock-admin-jwt-${Date.now()}`,
      });
      return buildApiResponse(session, 'Chào mừng Quản trị viên PawPalace!');
    }

    const members = readLocalRepository<StoredMemberRecord[]>(
      MEMBERS_STORAGE_KEY,
      SEED_MEMBERS
    );

    const matched = members.find(
      (m) =>
        (m.phone.toLowerCase() === normalizedId ||
          (m.email && m.email.toLowerCase() === normalizedId)) &&
        m.password === payload.password
    );

    if (!matched) {
      return buildApiResponse(
        null,
        'Tài khoản hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.',
        false
      );
    }

    const member = stripPassword(matched);
    const session = persistAuthSession({
      member: { ...member, role: 'member' },
      role: 'member',
      accessToken: `mock-jwt-${member.id}-${Date.now()}`,
    });
    return buildApiResponse(session, 'Đăng nhập thành công');
  },

  async register(payload: RegisterRequestDto) {
    const members = readLocalRepository<StoredMemberRecord[]>(
      MEMBERS_STORAGE_KEY,
      SEED_MEMBERS
    );

    const normalizedPhone = payload.phone.trim();
    const normalizedEmail = payload.email?.trim().toLowerCase();

    const phoneExists = members.some((m) => m.phone === normalizedPhone);
    if (phoneExists) {
      return buildApiResponse(
        null,
        'Số điện thoại này đã được đăng ký thành viên PawPalace.',
        false
      );
    }

    if (
      normalizedEmail &&
      members.some((m) => m.email?.toLowerCase() === normalizedEmail)
    ) {
      return buildApiResponse(
        null,
        'Email này đã được sử dụng cho một tài khoản khác.',
        false
      );
    }

    const now = new Date().toISOString();
    const welcomePoints = 100;
    const { tier, discountPercent } = resolveTierAndDiscount(welcomePoints);

    const newRecord: StoredMemberRecord = {
      id: `mem-${Date.now()}`,
      memberCode: `PP-MEM-${Math.floor(1000 + Math.random() * 9000)}`,
      fullName: payload.fullName.trim(),
      phone: normalizedPhone,
      email: normalizedEmail || undefined,
      password: payload.password,
      petName: payload.petName?.trim() || undefined,
      petSpecies: payload.petSpecies || 'dog',
      points: welcomePoints,
      tier,
      discountPercent,
      role: 'member',
      joinedAt: now,
      pointHistory: [
        {
          id: `ph-${Date.now()}`,
          title: 'Quà tặng chào mừng Thành viên mới',
          description: 'Tặng ngay 100 điểm thưởng khi đăng ký PawPalace Club',
          pointsDelta: welcomePoints,
          category: 'bonus',
          createdAt: now,
        },
      ],
    };

    writeLocalRepository(MEMBERS_STORAGE_KEY, [newRecord, ...members]);

    const member = stripPassword(newRecord);
    const session = persistAuthSession({
      member,
      role: 'member',
      accessToken: `mock-jwt-${member.id}-${Date.now()}`,
    });
    return buildApiResponse(
      session,
      'Đăng ký thành công! Bạn được tặng 100 điểm thưởng chào mừng.'
    );
  },

  async getCurrentMember() {
    const session = readCachedSession();
    if (!session?.member) {
      return buildApiResponse(null, 'Chưa đăng nhập', true);
    }

    if (session.role === 'admin' || session.member.role === 'admin') {
      return buildApiResponse(
        { ...session.member, role: 'admin' },
        'Lấy thông tin quản trị viên thành công'
      );
    }

    const members = readLocalRepository<StoredMemberRecord[]>(
      MEMBERS_STORAGE_KEY,
      SEED_MEMBERS
    );
    const latest = members.find((m) => m.id === session.member.id);
    return buildApiResponse(
      latest ? stripPassword(latest) : session.member,
      'Lấy thông tin thành viên thành công'
    );
  },

  async logout() {
    clearAuthSession();
    return buildApiResponse(true, 'Đã đăng xuất');
  },
};

const apiAuthRepository: IAuthRepository = {
  async login(payload) {
    const res = await fetchApi<AuthResponseDto | null>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (res.success && res.data) {
      const saved = persistAuthSession(res.data);
      return { ...res, data: saved };
    }
    return res;
  },

  async register(payload) {
    const res = await fetchApi<AuthResponseDto | null>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (res.success && res.data) {
      const saved = persistAuthSession(res.data);
      return { ...res, data: saved };
    }
    return res;
  },

  async getCurrentMember() {
    const token = getStoredAuthToken();
    if (!token) {
      return buildApiResponse(null, 'Chưa đăng nhập', true);
    }

    const res = await fetchApi<MemberDto | null>('/auth/me');
    if (res.success && res.data) {
      const cached = readCachedSession();
      persistAuthSession({
        member: res.data,
        role: res.data.role || cached?.role || 'member',
        accessToken: token,
        token,
        user: cached?.user,
      });
      return res;
    }

    // Only clear session if token was rejected (not temporary network outage)
    if (res.message && !res.message.includes('Không thể kết nối')) {
      clearAuthSession();
      return buildApiResponse(null, 'Phiên đăng nhập đã hết hạn', false);
    }

    const cached = readCachedSession();
    return buildApiResponse(
      cached?.member ?? null,
      cached?.member ? 'Đang dùng phiên lưu tạm' : 'Chưa đăng nhập',
      Boolean(cached?.member)
    );
  },

  async logout() {
    const token = getStoredAuthToken();
    clearAuthSession();
    if (token) {
      await fetchApi<boolean>('/auth/logout', { method: 'POST' }).catch(
        () => null
      );
    }
    return buildApiResponse(true, 'Đã đăng xuất thành công');
  },
};

export const authService = {
  ...(MOCK_MODE ? mockAuthRepository : apiAuthRepository),
  subscribe(callback: () => void) {
    return subscribeDataSync(AUTH_SESSION_STORAGE_KEY, callback);
  },
};
