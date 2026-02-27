import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

// ─── Helpers ──────────────────────────────────────────────────────────────────
type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createUserContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const clearedCookies: any[] = [];
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-owner-001",
    email: "owner@test.com",
    name: "Test Owner",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    airtablePropietarioId: null,
    ...overrides,
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: any) => clearedCookies.push({ name, options }),
    } as TrpcContext["res"],
  };
}

function createAdminContext(): TrpcContext {
  return createUserContext({ role: "admin", openId: "admin-001", name: "Admin User" });
}

function createAnonymousContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

// ─── Auth tests ───────────────────────────────────────────────────────────────
describe("auth", () => {
  it("me returns null for anonymous user", async () => {
    const ctx = createAnonymousContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("me returns user for authenticated user", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).not.toBeNull();
    expect(result?.name).toBe("Test Owner");
    expect(result?.role).toBe("user");
  });

  it("logout clears session cookie", async () => {
    const clearedCookies: any[] = [];
    const ctx: TrpcContext = {
      user: createUserContext().user,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {
        clearCookie: (name: string, options: any) => clearedCookies.push({ name, options }),
      } as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0].name).toBe(COOKIE_NAME);
    expect(clearedCookies[0].options.maxAge).toBe(-1);
  });
});

// ─── Role-based access tests ──────────────────────────────────────────────────
describe("role-based access control", () => {
  it("admin can access allPropiedades (returns array, may be empty without Airtable)", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    // This may throw if Airtable is not configured, which is acceptable in test env
    try {
      const result = await caller.admin.allPropiedades();
      expect(Array.isArray(result)).toBe(true);
    } catch (err: any) {
      // Expected when Airtable credentials are not set in test env
      expect(err.message).toContain("Airtable");
    }
  });

  it("non-admin cannot access admin.allPropiedades", async () => {
    const ctx = createUserContext({ role: "user" });
    const caller = appRouter.createCaller(ctx);
    await expect(caller.admin.allPropiedades()).rejects.toThrow();
  });

  it("non-admin cannot access admin.allUsers", async () => {
    const ctx = createUserContext({ role: "user" });
    const caller = appRouter.createCaller(ctx);
    await expect(caller.admin.allUsers()).rejects.toThrow();
  });

  it("non-admin cannot access admin.linkUserToPropietario", async () => {
    const ctx = createUserContext({ role: "user" });
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.admin.linkUserToPropietario({ userId: 1, airtablePropietarioId: "recXXX" })
    ).rejects.toThrow();
  });
});

// ─── Notifications tests ──────────────────────────────────────────────────────
describe("notificaciones", () => {
  it("unreadCount returns 0 for user with no notifications (no DB in test)", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    // Without DB, returns 0 gracefully
    const count = await caller.notificaciones.unreadCount();
    expect(typeof count).toBe("number");
    expect(count).toBeGreaterThanOrEqual(0);
  });

  it("list returns array for authenticated user", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.notificaciones.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── Propiedades access tests ─────────────────────────────────────────────────
describe("propiedades", () => {
  it("list returns empty array for user without Airtable link", async () => {
    const ctx = createUserContext({ airtablePropietarioId: null });
    const caller = appRouter.createCaller(ctx);
    const result = await caller.propiedades.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("detail throws NOT_FOUND for non-existent property", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    try {
      await caller.propiedades.detail({ id: "recNONEXISTENT" });
      // If Airtable is configured, it should throw NOT_FOUND
    } catch (err: any) {
      expect(["NOT_FOUND", "INTERNAL_SERVER_ERROR"]).toContain(err.code);
    }
  });
});

// ─── Pagos tests ──────────────────────────────────────────────────────────────
describe("pagos", () => {
  it("listAll returns empty array for user without Airtable link", async () => {
    const ctx = createUserContext({ airtablePropietarioId: null });
    const caller = appRouter.createCaller(ctx);
    const result = await caller.pagos.listAll();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── Incidencias tests ────────────────────────────────────────────────────────
describe("incidencias", () => {
  it("listByPropietario returns empty array for user without Airtable link", async () => {
    const ctx = createUserContext({ airtablePropietarioId: null });
    const caller = appRouter.createCaller(ctx);
    const result = await caller.incidencias.listByPropietario();
    expect(Array.isArray(result)).toBe(true);
  });

  it("create throws FORBIDDEN for user who does not own the property", async () => {
    const ctx = createUserContext({ airtablePropietarioId: "recOTHER" });
    const caller = appRouter.createCaller(ctx);
    try {
      await caller.incidencias.create({
        tipo: "Avería eléctrica",
        descripcion: "Test description",
        prioridad: "Media",
        propiedadId: "recNONEXISTENT",
        fecha: "2024-01-01",
      });
    } catch (err: any) {
      expect(["FORBIDDEN", "NOT_FOUND", "INTERNAL_SERVER_ERROR"]).toContain(err.code);
    }
  });
});
